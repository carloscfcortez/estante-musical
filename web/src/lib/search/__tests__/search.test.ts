import pg from "pg";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Sql } from "../db-types";
import { parseInstrument } from "../instruments";
import { parseWorkLabel, guessFromFileName } from "../extract";
import { ensureSearchSchema } from "../schema";
import { addSource, indexUploadedPdf, syncSource } from "../indexer";
import { searchScores, searchWorks, toTsQuery } from "../search";
import type { Fetcher } from "../sources";

// Tabela scores igual à do app (src/lib/db.ts)
const APP_SCHEMA = `
DROP TABLE IF EXISTS scores CASCADE; DROP TABLE IF EXISTS sources CASCADE;
CREATE TABLE scores (id TEXT PRIMARY KEY, orchestra_id TEXT NOT NULL, title TEXT NOT NULL, composer TEXT,
  category TEXT, instrument TEXT, tags TEXT, source_type TEXT, source_url TEXT, file_name TEXT,
  text_content TEXT, file_key TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT now());`;

async function pdf(lines: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage();
  lines.forEach((l, i) => page.drawText(l, { x: 40, y: 780 - i * 20, size: 12, font }));
  return doc.save();
}

const PARTS = ["Violin 1", "Violin 2", "Clarinet in Bb 1", "Trumpet in Bb 1,2", "Horn in F 3", "Full Score", "Cifra Reduzida", "5-string Bass Guitar", "Alto Saxophone 1"];

function folderHtml(num: string, files: string[]) {
  return `<html><body><div class="flip-entries">${files.map((f, i) =>
    `<div class="flip-entry" id="entry-file${num}x${i}xxxxxxxx"><div class="flip-entry-info"><a href="https://drive.google.com/file/d/file${num}x${i}xxxxxxxx/view?usp=drive_web"><div class="flip-entry-title">${num} - ${f}.pdf</div></a></div></div>`).join("")}</div></body></html>`;
}

const SITE = `<html><body>
<a class="XqQF9c" href="https://drive.google.com/drive/folders/folder001xxxxxx"><span>001 - Chuvas de Graça (THERE SHALL BE SHOWERS OF BLESSING)</span></a>
<a href="https://drive.google.com/drive/u/0/folders/folder003xxxxxx">003 - Plena Paz (THE HALLELUJAH SIDE)</a>
<a href="https://www.google.com/url?q=https://drive.google.com/drive/folders/folder010xxxxxx&sa=D">010 - Eu te Louvo (I WILL PRAISE HIM)</a>
<a href="/outra-pagina">Contato</a></body></html>`;

let lyric: Uint8Array;
let other: Uint8Array;
let siteHtml = SITE;
const fetcher: Fetcher = async (url) => {
  if (url.startsWith("https://site.test")) return new Response(siteHtml);
  const folder = url.match(/embeddedfolderview\?id=folder(\d+)/);
  if (folder) return new Response(folderHtml(folder[1], PARTS));
  if (url.includes("uc?export=download")) return new Response((url.includes("file001") ? lyric : other) as BodyInit);
  return new Response("not found", { status: 404 });
};

const client = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:5433/t?host=/tmp" });
const db: Sql = async (text, params) => (await client.query(text, params as unknown[])).rows;
afterAll(() => client.end());
beforeEach(async () => {
  await db(APP_SCHEMA);
  await ensureSearchSchema(db);
  await ensureSearchSchema(db); // idempotente
  other = await pdf(["Hino", "Letra: Outro autor", "Outra letra qualquer"]);
  lyric = await pdf(["Chuvas de Graca", "Letra: Hinos da Harpa", "Chuvas de graça, chuvas pedimos Senhor"]);
  siteHtml = SITE;
});

describe("instrumentos", () => {
  it.each([
    ["001 - Violin 1", "violino", "Violino 1", "1"],
    ["Clarinet in Bb 2", "clarinete", "Clarinete (Sib) 2", "2"],
    ["Trumpet in Bb 1,2", "trompete", "Trompete (Sib) 1,2", "1,2"],
    ["Horn in F 3", "trompa", "Trompa (Fá) 3", "3"],
    ["Bass Clarinet in Bb", "clarone", "Clarone (Sib)", ""],
    ["Bass Trombone", "trombone-baixo", "Trombone baixo", ""],
    ["5-string Bass Guitar", "baixo", "Baixo elétrico", ""],
    ["Alto Saxophone 1", "sax-alto", "Sax alto 1", "1"],
    ["Violino II", "violino", "Violino 2", "2"],
    ["Full Score", "grade", "Grade (partitura geral)", ""],
    ["Cifra Reduzida", "cifra", "Cifra", ""],
    ["Violoncello", "violoncelo", "Violoncelo", ""],
    ["Contrabass", "contrabaixo", "Contrabaixo acústico", ""],
    ["Euphonium Bb", "bombardino", "Bombardino (Sib)", ""],
  ])("%s", (text, key, label, part) => {
    expect(parseInstrument(text)).toEqual({ key, label, part });
  });

  it("nomes de arquivo", () => {
    expect(parseWorkLabel("001 - Chuvas de Graça (THERE SHALL BE SHOWERS OF BLESSING)")).toEqual({ number: 1, title: "Chuvas de Graça", altTitle: "THERE SHALL BE SHOWERS OF BLESSING" });
    expect(guessFromFileName("Bach - Jesus Alegria dos Homens - Violino 2.pdf")).toMatchObject({ composer: "Bach", title: "Jesus Alegria dos Homens", instrument: { key: "violino", part: "2" } });
    expect(guessFromFileName("Ária na corda Sol (Viola).pdf")).toMatchObject({ title: "Ária na corda Sol", instrument: { key: "viola" } });
    expect(toTsQuery('chuvas de "graça" & !')).toBe('chuvas:* & graca:*');
  });
});

describe("sincronização de site com pastas do Drive", () => {
  it("indexa cada PDF como parte do hino, baixa só grade/cifra, e é incremental", async () => {
    const sid = await addSource(db, { orchestraId: "o1", kind: "website", name: "Hinos da Harpa", location: "https://site.test/harpa" });
    let downloads = 0;
    const counting: Fetcher = async (u) => { if (u.includes("uc?export")) downloads++; return fetcher(u); };
    const r = await syncSource(db, sid, { fetcher: counting });
    expect(r).toMatchObject({ added: 27, unchanged: 0, removed: 0, errors: [] });
    expect(downloads).toBe(6); // Full Score + Cifra de 3 hinos

    const [row] = await db("SELECT * FROM scores WHERE file_name = '001 - Trumpet in Bb 1,2.pdf'");
    expect(row).toMatchObject({ title: "Chuvas de Graça", hymn_number: 1, instrument: "Trompete (Sib) 1,2", instrument_key: "trompete", part: "1,2", source_type: "drive", category: "louvor", alt_title: "THERE SHALL BE SHOWERS OF BLESSING" });

    // segunda sync: nada novo; hino 010 some do site -> partes removidas
    siteHtml = SITE.replace(/<a href="https:\/\/www\.google\.com[^]*?<\/a>/, "");
    const r2 = await syncSource(db, sid, { fetcher });
    expect(r2).toMatchObject({ added: 0, unchanged: 18, removed: 9 });
  });

  it("não apaga nada se a listagem falhar", async () => {
    const sid = await addSource(db, { orchestraId: "o1", kind: "website", name: "H", location: "https://site.test/harpa" });
    await syncSource(db, sid, { fetcher, textMode: "none" });
    const r = await syncSource(db, sid, { fetcher: async () => new Response("x", { status: 500 }) });
    expect(r.removed).toBe(0);
    expect(r.errors[0]).toMatch(/listagem/);
  });
});

describe("busca", () => {
  beforeEach(async () => {
    const sid = await addSource(db, { orchestraId: "o1", kind: "website", name: "Hinos da Harpa", location: "https://site.test/harpa" });
    await syncSource(db, sid, { fetcher });
  });

  it("acha por título sem acento e põe a parte do usuário no topo", async () => {
    const res = await searchWorks(db, { orchestraId: "o1", q: "chuvas de graca", userInstrument: "trompete" });
    expect(res.total).toBe(1);
    const w = res.works[0];
    expect(w).toMatchObject({ title: "Chuvas de Graça", hymn_number: 1 });
    expect(w.recommended?.instrument).toBe("Trompete (Sib) 1,2");
    expect(w.parts[0].recommended).toBe(true);
    expect(w.parts.filter((p) => p.recommended)).toHaveLength(1);
  });

  it("com parte no perfil, a parte certa vem primeiro", async () => {
    const flat = await searchScores(db, { orchestraId: "o1", q: "plena paz", userInstrument: "violino:2" });
    expect(flat.slice(0, 2).map((s) => s.instrument)).toEqual(["Violino 2", "Violino 1"]);
  });

  it("busca por número, título em inglês, instrumento em pt/en e letra", async () => {
    expect((await searchWorks(db, { orchestraId: "o1", q: "3" })).works[0].title).toBe("Plena Paz");
    expect((await searchWorks(db, { orchestraId: "o1", q: "hallelujah" })).works[0].title).toBe("Plena Paz");
    const trumpet = await searchScores(db, { orchestraId: "o1", q: "eu te louvo trompete" });
    expect(trumpet.map((s) => s.instrument_key)).toEqual(["trompete"]);
    expect(await searchScores(db, { orchestraId: "o1", q: "louvo trumpet" })).toHaveLength(1);
    const lyr = await searchScores(db, { orchestraId: "o1", q: "pedimos senhor" });
    expect(lyr.length).toBeGreaterThan(0);
    expect(lyr[0].snippet).toMatch(/\[pedimos\]/i);
  });

  it("lista plana: partes do usuário de todas as obras primeiro", async () => {
    const flat = await searchScores(db, { orchestraId: "o1", q: "", userInstrument: "trompete" });
    expect(flat.slice(0, 3).map((s) => [s.hymn_number, s.instrument_key])).toEqual([[1, "trompete"], [3, "trompete"], [10, "trompete"]]);
    expect(flat.slice(3).some((s) => s.recommended)).toBe(false);
  });

  it("filtros e isolamento por orquestra", async () => {
    expect(await searchScores(db, { orchestraId: "o1", instrumentKey: "violino" })).toHaveLength(6);
    expect(await searchScores(db, { orchestraId: "outra", q: "chuvas" })).toHaveLength(0);
    expect((await searchWorks(db, { orchestraId: "o1", q: "" })).works.map((w) => w.hymn_number)).toEqual([1, 3, 10]);
    await expect(searchScores(db, { orchestraId: "o1", q: "a' & !(:* |" })).resolves.toBeDefined();
  });

  it("paginação por obra no banco, mesmo com mais de 5.000 partes", async () => {
    // 220 hinos x 30 partes = 6.600 linhas, como uma fonte grande
    await db(`INSERT INTO scores (id, orchestra_id, title, work_title, hymn_number, instrument, instrument_key, source_type, category)
      SELECT 'big-' || h || '-' || i, 'big', 'Hino ' || h, 'Hino ' || h, h,
             CASE WHEN i = 1 THEN 'Trompete 1' ELSE 'Parte ' || i END, CASE WHEN i = 1 THEN 'trompete' END, 'drive', 'louvor'
      FROM generate_series(1, 220) h, generate_series(1, 30) i`);
    const p1 = await searchWorks(db, { orchestraId: "big", limit: 20, userInstrument: "trompete" });
    expect(p1.total).toBe(220);
    expect(p1.works.map((w) => w.hymn_number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(p1.works.every((w) => w.parts.length === 30 && w.parts[0].instrument_key === "trompete")).toBe(true);
    const last = await searchWorks(db, { orchestraId: "big", limit: 20, offset: 200 });
    expect(last.works.map((w) => w.hymn_number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 201));
    const q = await searchWorks(db, { orchestraId: "big", q: "hino", limit: 5, offset: 215 });
    expect(q.total).toBe(220);
    expect(q.works).toHaveLength(5);
    expect(q.facets.instruments).toEqual([{ key: "trompete", count: 220 }]);
  });

  it("número sem hino correspondente cai na busca por texto sem erro", async () => {
    const r = await searchWorks(db, { orchestraId: "o1", q: "402" });
    expect(r.total).toBe(0);
    const pageQ = await searchWorks(db, { orchestraId: "o1", q: "402", category: "louvor", instrumentKey: "trompete" });
    expect(pageQ.works).toEqual([]);
  });

  it("página seguinte não repete obras", async () => {
    const a = await searchWorks(db, { orchestraId: "o1", limit: 2 });
    const b = await searchWorks(db, { orchestraId: "o1", limit: 2, offset: 2 });
    expect(a.total).toBe(3);
    expect([...a.works, ...b.works].map((w) => w.hymn_number)).toEqual([1, 3, 10]);
  });

  it("tolera erro de digitação no título", async () => {
    const res = await searchWorks(db, { orchestraId: "o1", q: "chuva de grassa" });
    expect(res.fuzzy).toBe(true);
    expect(res.works[0].title).toBe("Chuvas de Graça");
  });
});

describe("upload", () => {
  it("indexa texto e detecta instrumento sem sobrescrever o que o usuário digitou", async () => {
    await db("INSERT INTO scores (id, orchestra_id, title, category, source_type, file_name) VALUES ('s1','o1','Grande é o Senhor','orquestra','pdf','grande-e-o-senhor.pdf')");
    await indexUploadedPdf(db, "s1", await pdf(["Grande e o Senhor", "Compositor: Fulano de Tal", "Violino 1"]));
    const [row] = await db("SELECT * FROM scores WHERE id='s1'");
    expect(row).toMatchObject({ composer: "Fulano de Tal", instrument: "Violino 1", instrument_key: "violino", part: "1" });
    const hit = await searchScores(db, { orchestraId: "o1", q: "fulano", userInstrument: "violino" });
    expect(hit[0]).toMatchObject({ id: "s1", recommended: true });
  });
});
