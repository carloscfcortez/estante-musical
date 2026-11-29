import { parse } from "node-html-parser";

/**
 * Conectores de fonte. Cada um lista documentos e baixa bytes sob demanda.
 *
 * - upload:  PDFs enviados pelo app (data/uploads). Indexados por indexUploadedPdf().
 * - website: uma página (ex.: Google Sites) com links para PDFs, arquivos ou PASTAS do Drive.
 *            Cada pasta vira uma obra (hino) e cada PDF dentro dela uma parte.
 * - gdrive:  uma pasta do Drive (e subpastas).
 *
 * Pastas/arquivos PÚBLICOS ("qualquer pessoa com o link") são lidos sem login,
 * pela visão embutida do Drive. SUPOSIÇÃO: pastas privadas ficam para a v2
 * (exigem o token OAuth do usuário com escopo drive.readonly e o consentimento dele).
 */

export type RemoteDoc = {
  externalId: string;
  fileName: string;
  /** Texto do link/pasta que agrupa as partes, ex.: "001 - Chuvas de Graça (…)" */
  workLabel?: string;
  viewUrl?: string;
  fetch: () => Promise<Uint8Array>;
};

export type Fetcher = (url: string) => Promise<Response>;

const UA = "Mozilla/5.0 (compatible; partituras-indexer/0.1)";
export const defaultFetcher: Fetcher = (url) =>
  fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(60_000) });

async function getText(f: Fetcher, url: string): Promise<string> {
  const r = await f(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${url}`);
  return r.text();
}

async function getBytes(f: Fetcher, url: string): Promise<Uint8Array> {
  const r = await f(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${url}`);
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length < 5 || String.fromCharCode(...buf.slice(0, 5)) !== "%PDF-") {
    throw new Error(`não é PDF (talvez privado ou grande demais para download direto): ${url}`);
  }
  return buf;
}

/** Desembrulha links de redirecionamento do Google (google.com/url?q=…). */
function unwrap(href: string): string {
  try {
    const u = new URL(href);
    if (/(^|\.)google\.com$/.test(u.hostname) && u.pathname === "/url") return u.searchParams.get("q") ?? href;
  } catch {}
  return href;
}

export function driveFolderId(url: string): string | null {
  return url.match(/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|embeddedfolderview\?id=|open\?id=)([\w-]{10,})/)?.[1] ?? null;
}
export function driveFileId(url: string): string | null {
  return url.match(/(?:drive|docs)\.google\.com\/(?:file\/d\/|uc\?(?:[^#]*&)?id=)([\w-]{10,})/)?.[1] ?? null;
}
export const driveDownloadUrl = (id: string) => `https://drive.google.com/uc?export=download&id=${id}`;
export const driveViewUrl = (id: string) => `https://drive.google.com/file/d/${id}/view`;

type DriveEntry = { id: string; name: string; isFolder: boolean };

/** Lista uma pasta pública do Drive pela visão embutida (sem API key, sem login). */
export async function listPublicDriveFolder(f: Fetcher, folderId: string): Promise<DriveEntry[] & { folderName?: string }> {
  const html = await getText(f, `https://drive.google.com/embeddedfolderview?id=${folderId}`);
  const root = parse(html);
  const entries: DriveEntry[] & { folderName?: string } = root.querySelectorAll(".flip-entry").map((el) => {
    const id = (el.getAttribute("id") ?? "").replace(/^entry-/, "");
    const href = el.querySelector("a")?.getAttribute("href") ?? "";
    const name = el.querySelector(".flip-entry-title")?.text.trim() ?? id;
    return { id, name, isFolder: /\/folders\//.test(href) };
  }).filter((e) => e.id);
  entries.folderName = root.querySelector("title")?.text.trim() || undefined;
  return entries;
}

async function* walkDriveFolder(f: Fetcher, folderId: string, workLabel: string | undefined, depth = 0): AsyncGenerator<RemoteDoc> {
  const entries = await listPublicDriveFolder(f, folderId);
  workLabel ??= entries.folderName; // link sem texto (ex.: iframe): usa o nome da pasta
  for (const e of entries) {
    if (e.isFolder) {
      if (depth < 3) yield* walkDriveFolder(f, e.id, workLabel ?? e.name, depth + 1);
    } else if (/\.pdf$/i.test(e.name)) {
      yield {
        externalId: `gdrive:${e.id}`,
        fileName: e.name,
        workLabel,
        viewUrl: driveViewUrl(e.id),
        fetch: () => getBytes(f, driveDownloadUrl(e.id)),
      };
    }
  }
}

export type CrawlOptions = {
  /** Quantos níveis de subpáginas do mesmo site seguir (0 = só a página informada). */
  depth?: number;
  /** Limite de páginas por sincronização. */
  maxPages?: number;
};

/**
 * Página (ex.: Google Sites) com links para pastas/arquivos do Drive e PDFs.
 * Com `depth` > 0, também abre os links para subpáginas do mesmo site
 * (mesmo domínio e caminho que começa com o da URL informada) e indexa o que houver nelas.
 */
export class WebsiteSource {
  /** Problemas não fatais (pasta privada, página fora do ar). Se houver, o indexador não remove nada. */
  problems: string[] = [];
  private seen = new Set<string>();

  constructor(private url: string, private f: Fetcher = defaultFetcher, private opts: CrawlOptions = {}) {}

  async *listDocs(): AsyncGenerator<RemoteDoc> {
    const start = new URL(this.url);
    const prefix = start.pathname.replace(/\/+$/, "");
    const maxDepth = Math.min(Math.max(this.opts.depth ?? 0, 0), 3);
    const maxPages = this.opts.maxPages ?? 200;
    const queue: { url: string; depth: number }[] = [{ url: start.toString(), depth: 0 }];
    const visited = new Set<string>();

    while (queue.length && visited.size < maxPages) {
      const { url, depth } = queue.shift()!;
      const pageKey = url.replace(/[#?].*$/, "").replace(/\/+$/, "");
      if (visited.has(pageKey)) continue;
      visited.add(pageKey);

      let html: string;
      try {
        html = await getText(this.f, url);
      } catch (e) {
        if (depth === 0) throw e; // a página principal precisa abrir
        this.problems.push(`página ${url}: ${(e as Error).message}`);
        continue;
      }
      const root = parse(html);
      const links = [
        ...root.querySelectorAll("a[href]").map((a) => ({ raw: a.getAttribute("href")!, label: a.text.replace(/\s+/g, " ").trim() })),
        ...root.querySelectorAll("iframe[src]").map((f) => ({ raw: f.getAttribute("src")!, label: "" })),
      ];
      for (const { raw, label } of links) {
        let href: string;
        try { href = unwrap(new URL(raw, url).toString()); } catch { continue; }
        yield* this.handleLink(href, label);
        if (depth < maxDepth) {
          const u = new URL(href);
          const path = u.pathname.replace(/\/+$/, "");
          if (u.origin === start.origin && path.startsWith(prefix) && path !== prefix && !/\.[a-z0-9]{2,4}$/i.test(path)) {
            queue.push({ url: u.origin + u.pathname, depth: depth + 1 });
          }
        }
      }
    }
    if (queue.length) this.problems.push(`limite de ${maxPages} páginas atingido`);
  }

  private async *handleLink(href: string, label: string): AsyncGenerator<RemoteDoc> {
    const folder = driveFolderId(href);
    const file = folder ? null : driveFileId(href);
    const key = folder ?? file ?? href;
    if (this.seen.has(key)) return;
    if (folder) {
      this.seen.add(key);
      try {
        // lista a pasta inteira antes de devolver, para que uma falha não deixe a pasta pela metade
        const docs: RemoteDoc[] = [];
        for await (const d of walkDriveFolder(this.f, folder, label || undefined)) docs.push(d);
        yield* docs;
      } catch (e) {
        this.problems.push(`pasta ${label || folder}: ${(e as Error).message}`);
      }
    } else if (file) {
      this.seen.add(key);
      yield { externalId: `gdrive:${file}`, fileName: label ? `${label}.pdf` : `${file}.pdf`, viewUrl: driveViewUrl(file), fetch: () => getBytes(this.f, driveDownloadUrl(file)) };
    } else if (/\.pdf(?:$|[?#])/i.test(new URL(href).pathname + new URL(href).search)) {
      this.seen.add(key);
      const name = decodeURIComponent(new URL(href).pathname.split("/").pop() ?? "arquivo.pdf");
      yield { externalId: href, fileName: label.length > 3 ? `${label}.pdf` : name, viewUrl: href, fetch: () => getBytes(this.f, href) };
    }
  }
}

export class DriveFolderSource {
  problems: string[] = [];
  private folderId: string;
  constructor(location: string, private f: Fetcher = defaultFetcher) {
    this.folderId = driveFolderId(location) ?? location;
  }
  async *listDocs(): AsyncGenerator<RemoteDoc> {
    // Subpastas no 1º nível viram obras (um hino por pasta); PDFs soltos ficam sem agrupamento.
    for (const e of await listPublicDriveFolder(this.f, this.folderId)) {
      if (e.isFolder) yield* walkDriveFolder(this.f, e.id, e.name, 1);
      else if (/\.pdf$/i.test(e.name))
        yield { externalId: `gdrive:${e.id}`, fileName: e.name, viewUrl: driveViewUrl(e.id), fetch: () => getBytes(this.f, driveDownloadUrl(e.id)) };
    }
  }
}

export function buildSource(kind: string, location: string, f: Fetcher = defaultFetcher, crawl: CrawlOptions = {}) {
  if (kind === "website") return new WebsiteSource(location, f, crawl);
  if (kind === "gdrive") return new DriveFolderSource(location, f);
  throw new Error(`Fonte do tipo "${kind}" não é sincronizável (uploads usam indexUploadedPdf)`);
}
