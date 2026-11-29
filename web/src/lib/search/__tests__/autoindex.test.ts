import pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Sql } from "../db-types";
import { ensureSearchSchema } from "../schema";
import { addSource, claimSource, runDueSyncs, syncSource, updateSource } from "../indexer";
import type { Fetcher } from "../sources";

const client = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:5433/t?host=/tmp" });
const db: Sql = async (text, params) => (await client.query(text, params as unknown[])).rows;
afterAll(() => client.end());

const folder = (n: string, files: string[]) =>
  `<title>${n === "900" ? "Corinho 900" : n}</title><div>${files.map((f, i) => `<div class="flip-entry" id="entry-f${n}x${i}xxxxxxxxxx"><a href="https://drive.google.com/file/d/f${n}x${i}xxxxxxxxxx/view"><div class="flip-entry-title">${n} - ${f}.pdf</div></a></div>`).join("")}</div>`;

// Site com página inicial -> subpáginas (harpa, corinhos) -> pastas do Drive
const pages: Record<string, string> = {
  "https://site.test/view/m/home/partituras": `
    <a href="/view/m/home/partituras/hinos-da-harpa">Hinos da Harpa</a>
    <a href="/view/m/home/partituras/corinhos">Corinhos</a>
    <a href="/view/m/home/contato">Contato (fora do caminho)</a>
    <a href="https://outro.test/view/m/home/partituras/x">Outro site</a>`,
  "https://site.test/view/m/home/partituras/hinos-da-harpa": `
    <a href="https://drive.google.com/drive/folders/pasta001xxxxxx">001 - Chuvas de Graça</a>
    <a href="https://drive.google.com/drive/u/0/folders/pasta002xxxxxx">002 - Saudosa Lembrança</a>`,
  "https://site.test/view/m/home/partituras/corinhos": `
    <iframe src="https://drive.google.com/embeddedfolderview?id=pasta900xxxxxx#list"></iframe>`,
};
let privateFolder = "";
const visited: string[] = [];
const fetcher: Fetcher = async (url) => {
  visited.push(url);
  if (pages[url]) return new Response(pages[url]);
  const m = url.match(/embeddedfolderview\?id=pasta(\d+)/);
  if (m) return m[1] === privateFolder ? new Response("login", { status: 403 }) : new Response(folder(m[1], ["Violin 1", "Trumpet in Bb 1,2"]));
  return new Response("404", { status: 404 });
};

beforeEach(async () => {
  await db(`DROP TABLE IF EXISTS scores CASCADE; DROP TABLE IF EXISTS sources CASCADE;
    CREATE TABLE scores (id TEXT PRIMARY KEY, orchestra_id TEXT NOT NULL, title TEXT NOT NULL, composer TEXT,
      category TEXT, instrument TEXT, tags TEXT, source_type TEXT, source_url TEXT, file_name TEXT,
      text_content TEXT, file_key TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT now());`);
  await ensureSearchSchema(db);
  privateFolder = "";
  visited.length = 0;
});

describe("rastreamento de subpáginas", () => {
  it("depth 0 só lê a página informada", async () => {
    const id = await addSource(db, { orchestraId: "o1", kind: "website", name: "S", location: "https://site.test/view/m/home/partituras" });
    const r = await syncSource(db, id, { fetcher, textMode: "none" });
    expect(r.added).toBe(0);
  });

  it("depth 1 segue subpáginas do mesmo site e acha pastas em links e iframes", async () => {
    const id = await addSource(db, { orchestraId: "o1", kind: "website", name: "S", location: "https://site.test/view/m/home/partituras", crawlDepth: 1 });
    const r = await syncSource(db, id, { fetcher, textMode: "none" });
    expect(r).toMatchObject({ added: 6, errors: [] });
    expect(visited.some((u) => u.includes("contato") || u.includes("outro.test"))).toBe(false);
    const rows = await db<{ hymn_number: number | null; title: string }>("SELECT DISTINCT hymn_number, title FROM scores ORDER BY 1");
    expect(rows.map((x) => [x.hymn_number, x.title])).toEqual([[1, "Chuvas de Graça"], [2, "Saudosa Lembrança"], [900, "Corinho 900"]]);
  });

  it("pasta privada vira aviso, o resto é indexado e nada é removido", async () => {
    const id = await addSource(db, { orchestraId: "o1", kind: "website", name: "S", location: "https://site.test/view/m/home/partituras", crawlDepth: 1 });
    await syncSource(db, id, { fetcher, textMode: "none" });
    privateFolder = "002";
    const r = await syncSource(db, id, { fetcher, textMode: "none" });
    expect(r.removed).toBe(0);
    expect(r.errors.join()).toMatch(/pasta 002 - Saudosa Lembrança: HTTP 403/);
    expect((await db("SELECT 1 FROM scores")).length).toBe(6);
  });
});

describe("auto indexador agendado", () => {
  it("roda fontes vencidas, agenda a próxima e respeita a trava", async () => {
    const a = await addSource(db, { orchestraId: "o1", kind: "website", name: "A", location: "https://site.test/view/m/home/partituras/hinos-da-harpa", autoSyncHours: 24 });
    const b = await addSource(db, { orchestraId: "o1", kind: "website", name: "B", location: "https://site.test/view/m/home/partituras/corinhos", autoSyncHours: 0 });
    const c = await addSource(db, { orchestraId: "o1", kind: "website", name: "C", location: "https://site.test/view/m/home/partituras/corinhos", autoSyncHours: 6 });
    expect(await claimSource(db, c)).toBe(true); // C já está sincronizando em outro servidor

    const first = await runDueSyncs(db, { fetcher });
    expect(first.map((x) => x.id)).toEqual([a]);
    expect(first[0].report?.added).toBe(4);

    const [sa] = await db<{ next_sync_at: Date; last_sync: Date; sync_lock_until: Date | null }>("SELECT * FROM sources WHERE id = $1", [a]);
    expect(sa.sync_lock_until).toBeNull();
    expect((+sa.next_sync_at - +sa.last_sync) / 3600e3).toBe(24);

    // nada vencido agora (A agendada para amanhã, B manual, C travada)
    expect(await runDueSyncs(db, { fetcher })).toEqual([]);

    // vence A de novo: reindexa sem duplicar
    await db("UPDATE sources SET next_sync_at = now() - interval '1 minute' WHERE id = $1", [a]);
    const again = await runDueSyncs(db, { fetcher });
    expect(again[0].report).toMatchObject({ added: 0, unchanged: 4 });
    expect(b).toBeGreaterThan(0);
  });

  it("mudar a frequência reagenda; 0 desliga", async () => {
    const a = await addSource(db, { orchestraId: "o1", kind: "website", name: "A", location: "https://site.test/view/m/home/partituras/hinos-da-harpa" });
    await syncSource(db, a, { fetcher, textMode: "none" });
    await updateSource(db, a, { autoSyncHours: 6 });
    let [s] = await db<{ next_sync_at: Date | null; last_sync: Date }>("SELECT * FROM sources WHERE id = $1", [a]);
    expect((+s.next_sync_at! - +s.last_sync) / 3600e3).toBe(6);
    await updateSource(db, a, { autoSyncHours: 0 });
    [s] = await db("SELECT * FROM sources WHERE id = $1", [a]);
    expect(s.next_sync_at).toBeNull();
  });

  it("fonte com erro é tentada de novo em 1 hora", async () => {
    const a = await addSource(db, { orchestraId: "o1", kind: "website", name: "A", location: "https://site.test/nao-existe" });
    const r = await runDueSyncs(db, { fetcher });
    expect(r[0].report?.errors[0]).toMatch(/listagem/);
    const [s] = await db<{ next_sync_at: Date }>("SELECT * FROM sources WHERE id = $1", [a]);
    expect(+s.next_sync_at).toBeGreaterThan(Date.now());
  });
});
