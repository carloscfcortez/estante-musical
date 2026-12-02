import fs from "node:fs/promises";
import path from "node:path";

// Arquivos: Firebase Storage (bucket privado, acesso só pelo servidor).
// Sem credenciais do Firebase (ex.: desenvolvimento), grava em ./data/uploads.
const useFirebase = !!(
  process.env.FIREBASE_STORAGE_BUCKET &&
  (process.env.FIREBASE_SERVICE_ACCOUNT || process.env.GOOGLE_APPLICATION_CREDENTIALS)
);
const LOCAL_DIR = path.join(process.cwd(), "data", "uploads");

async function bucket() {
  const { getApps, initializeApp, cert, applicationDefault } = await import("firebase-admin/app");
  const { getStorage } = await import("firebase-admin/storage");
  const app =
    getApps()[0] ??
    initializeApp({
      credential: process.env.FIREBASE_SERVICE_ACCOUNT
        ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
        : applicationDefault(),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });
  return getStorage(app).bucket();
}

const localPath = (key: string) => path.join(LOCAL_DIR, key.replace(/\.\./g, ""));

// Image scores keep one file per page in their own folder: orchestras/<id>/<scoreId>/page-1.jpg, page-2.png…
// file_key points at page 1; deleting it removes the whole folder, so callers that only know file_key
// (score, orchestra and account deletion) also clean up the other pages.
const PAGE_KEY = /^(.+\/)page-\d+\.[a-z0-9]+$/i;
export const pageKey = (orchestraId: string, scoreId: string, n: number, ext: string) =>
  `orchestras/${orchestraId}/${scoreId}/page-${n}.${ext}`;

export async function putFile(key: string, data: Buffer, contentType: string) {
  if (useFirebase) {
    await (await bucket()).file(key).save(data, { contentType, resumable: false });
    return;
  }
  await fs.mkdir(path.dirname(localPath(key)), { recursive: true });
  await fs.writeFile(localPath(key), data);
}

export async function getFile(key: string): Promise<Buffer> {
  if (useFirebase) return (await (await bucket()).file(key).download())[0];
  return fs.readFile(localPath(key));
}

export async function deleteFile(key: string) {
  const folder = key.match(PAGE_KEY)?.[1];
  if (useFirebase) {
    const b = await bucket();
    if (folder) await b.deleteFiles({ prefix: folder });
    else await b.file(key).delete({ ignoreNotFound: true });
    return;
  }
  if (folder) await fs.rm(localPath(folder), { recursive: true, force: true });
  else await fs.unlink(localPath(key)).catch(() => undefined);
}

export const putPdf = (key: string, data: Buffer) => putFile(key, data, "application/pdf");
export const getPdf = getFile;
export const deletePdf = deleteFile;

/** Size in bytes of a stored file (used to backfill scores.file_size). */
export async function pdfSize(key: string): Promise<number> {
  if (useFirebase) {
    const [meta] = await (await bucket()).file(key).getMetadata();
    return Number(meta.size ?? 0);
  }
  return (await fs.stat(localPath(key))).size;
}
