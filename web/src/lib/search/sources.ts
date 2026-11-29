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
export async function listPublicDriveFolder(f: Fetcher, folderId: string): Promise<DriveEntry[]> {
  const html = await getText(f, `https://drive.google.com/embeddedfolderview?id=${folderId}`);
  const root = parse(html);
  return root.querySelectorAll(".flip-entry").map((el) => {
    const id = (el.getAttribute("id") ?? "").replace(/^entry-/, "");
    const href = el.querySelector("a")?.getAttribute("href") ?? "";
    const name = el.querySelector(".flip-entry-title")?.text.trim() ?? id;
    return { id, name, isFolder: /\/folders\//.test(href) };
  }).filter((e) => e.id);
}

async function* walkDriveFolder(f: Fetcher, folderId: string, workLabel: string | undefined, depth = 0): AsyncGenerator<RemoteDoc> {
  for (const e of await listPublicDriveFolder(f, folderId)) {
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

export class WebsiteSource {
  constructor(private url: string, private f: Fetcher = defaultFetcher) {}

  async *listDocs(): AsyncGenerator<RemoteDoc> {
    const html = await getText(this.f, this.url);
    const root = parse(html);
    const seen = new Set<string>();
    for (const a of root.querySelectorAll("a[href]")) {
      const href = unwrap(new URL(a.getAttribute("href")!, this.url).toString());
      const label = a.text.replace(/\s+/g, " ").trim();
      const folder = driveFolderId(href);
      const file = folder ? null : driveFileId(href);
      const key = folder ?? file ?? href;
      if (seen.has(key)) continue;
      if (folder) {
        seen.add(key);
        yield* walkDriveFolder(this.f, folder, label || undefined);
      } else if (file) {
        seen.add(key);
        yield { externalId: `gdrive:${file}`, fileName: label ? `${label}.pdf` : `${file}.pdf`, viewUrl: driveViewUrl(file), fetch: () => getBytes(this.f, driveDownloadUrl(file)) };
      } else if (/\.pdf(?:$|[?#])/i.test(new URL(href).pathname + new URL(href).search)) {
        seen.add(key);
        const name = decodeURIComponent(new URL(href).pathname.split("/").pop() ?? "arquivo.pdf");
        yield { externalId: href, fileName: label.length > 3 ? `${label}.pdf` : name, viewUrl: href, fetch: () => getBytes(this.f, href) };
      }
    }
  }
}

export class DriveFolderSource {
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

export function buildSource(kind: string, location: string, f: Fetcher = defaultFetcher) {
  if (kind === "website") return new WebsiteSource(location, f);
  if (kind === "gdrive") return new DriveFolderSource(location, f);
  throw new Error(`Fonte do tipo "${kind}" não é sincronizável (uploads usam indexUploadedPdf)`);
}
