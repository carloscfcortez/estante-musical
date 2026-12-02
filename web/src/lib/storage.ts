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

export async function putPdf(key: string, data: Buffer) {
  if (useFirebase) {
    await (await bucket()).file(key).save(data, { contentType: "application/pdf", resumable: false });
    return;
  }
  await fs.mkdir(path.dirname(localPath(key)), { recursive: true });
  await fs.writeFile(localPath(key), data);
}

export async function getPdf(key: string): Promise<Buffer> {
  if (useFirebase) return (await (await bucket()).file(key).download())[0];
  return fs.readFile(localPath(key));
}

export async function deletePdf(key: string) {
  if (useFirebase) {
    await (await bucket()).file(key).delete({ ignoreNotFound: true });
    return;
  }
  await fs.unlink(localPath(key)).catch(() => undefined);
}

/** Size in bytes of a stored PDF (used to backfill scores.file_size). */
export async function pdfSize(key: string): Promise<number> {
  if (useFirebase) {
    const [meta] = await (await bucket()).file(key).getMetadata();
    return Number(meta.size ?? 0);
  }
  return (await fs.stat(localPath(key))).size;
}
