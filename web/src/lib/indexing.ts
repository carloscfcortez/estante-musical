import { indexUploadedPdf } from "./search/index";

// Chamado após o upload de um PDF. A indexação real vive em src/lib/search.
export async function afterUpload(scoreId: string, pdf: Buffer) {
  try {
    await indexUploadedPdf(scoreId, pdf);
  } catch (e) {
    console.warn("Indexação falhou:", e);
  }
}
