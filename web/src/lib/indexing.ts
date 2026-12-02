import { indexTextScore, indexUploadedPdf, refreshInstrument } from "./search/index";

// Chamado após o upload de um PDF. A indexação real vive em src/lib/search.
export async function afterUpload(scoreId: string, pdf: Buffer) {
  try {
    await indexUploadedPdf(scoreId, pdf);
  } catch (e) {
    console.warn("Indexação falhou:", e);
  }
}

// Imagens não têm texto (sem OCR): só mantém instrumento/obra coerentes para a busca.
export async function afterImageUpload(scoreId: string) {
  try {
    await refreshInstrument(scoreId);
  } catch (e) {
    console.warn("Indexação falhou:", e);
  }
}

// Partituras de texto: indexa o texto puro (chamado ao criar e ao editar o conteúdo).
export async function afterTextChange(scoreId: string, text: string) {
  try {
    await indexTextScore(scoreId, text);
  } catch (e) {
    console.warn("Indexação falhou:", e);
  }
}
