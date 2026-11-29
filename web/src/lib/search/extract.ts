import { extractText, getDocumentProxy, getMeta } from "unpdf";
import { parseInstrument, type ParsedInstrument } from "./instruments";

export type PdfInfo = { text: string; pages: number; title?: string; author?: string };

/**
 * Texto das primeiras páginas do PDF. PDFs escaneados (imagem) voltam com texto vazio.
 * SUPOSIÇÃO: OCR fica para depois; esses PDFs ainda são achados por título/instrumento.
 */
export async function readPdf(data: Uint8Array, maxPages = 30): Promise<PdfInfo> {
  try {
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const pages = pdf.numPages;
    const { text } = await extractText(pdf, { mergePages: false });
    const meta = await getMeta(pdf).catch(() => ({ info: {} as Record<string, unknown> }));
    const info = (meta.info ?? {}) as Record<string, string | undefined>;
    return {
      text: (text as string[]).slice(0, maxPages).join("\n").replace(/[ \t]+/g, " ").trim(),
      pages,
      title: info.Title?.trim() || undefined,
      author: info.Author?.trim() || undefined,
    };
  } catch {
    return { text: "", pages: 0 };
  }
}

export type WorkLabel = { number?: number; title: string; altTitle?: string };

/** "001 - Chuvas de Graça (THERE SHALL BE SHOWERS OF BLESSING)" -> {1, "Chuvas de Graça", "THERE SHALL…"} */
export function parseWorkLabel(label: string): WorkLabel {
  let s = label.replace(/\.pdf$/i, "").replace(/\s+/g, " ").trim();
  let number: number | undefined;
  const nm = s.match(/^(?:hino\s*)?n?[ºo°.]?\s*(\d{1,4})\s*[-–.:)]\s*(.+)$/i);
  if (nm) {
    number = parseInt(nm[1], 10);
    s = nm[2].trim();
  }
  let altTitle: string | undefined;
  const pm = s.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (pm && pm[1]) {
    s = pm[1].trim();
    altTitle = pm[2].trim();
  }
  return { number, title: s, altTitle };
}

export type FileGuess = {
  title: string;
  composer?: string;
  number?: number;
  instrument?: ParsedInstrument;
};

/**
 * Metadados a partir do nome do arquivo. Convenções aceitas:
 *   "001 - Violin 1.pdf"                      (pasta de um hino: só número + instrumento)
 *   "Compositor - Título - Instrumento.pdf"
 *   "Título (Instrumento).pdf" / "Título.pdf"
 */
export function guessFromFileName(fileName: string, pdf?: PdfInfo): FileGuess {
  const stem = fileName.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  let parts = stem.split(/\s+[-–]\s+/).map((p) => p.trim()).filter(Boolean);
  let number: number | undefined;
  if (parts.length > 1 && /^\d{1,4}$/.test(parts[0])) number = parseInt(parts.shift()!, 10);

  let instrument: ParsedInstrument | undefined;
  const last = parts[parts.length - 1] ?? "";
  const paren = last.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (paren && parseInstrument(paren[2])) {
    instrument = parseInstrument(paren[2])!;
    parts[parts.length - 1] = paren[1];
  } else if (parts.length > 0 && parseInstrument(last) && (parts.length > 1 || number !== undefined)) {
    instrument = parseInstrument(last)!;
    parts = parts.slice(0, -1);
  }
  if (!instrument) {
    const firstLines = pdf?.text.split("\n").slice(0, 15).join(" ") ?? "";
    instrument = parseInstrument(stem) ?? parseInstrument(firstLines) ?? undefined;
  }

  let composer: string | undefined;
  let title: string;
  if (parts.length >= 2) {
    composer = parts[0];
    title = parts.slice(1).join(" - ");
  } else {
    title = parts[0] ?? "";
  }
  if (!composer && pdf?.text) {
    const m = pdf.text.slice(0, 2000).match(/(?:compositor|composer|m[uú]sica|letra e m[uú]sica|autor|arr\.?|arranjo)\s*[:\-]\s*([^\n]{3,60})/i);
    if (m) composer = m[1].trim();
  }
  if (!composer && pdf?.author) composer = pdf.author;
  if ((!title || parts.length === 0) && pdf?.title && !/untitled|microsoft|\.pdf/i.test(pdf.title)) title = pdf.title;
  if (!title && number !== undefined) title = `${String(number).padStart(3, "0")}`;
  return { title: title || stem, composer, number, instrument };
}
