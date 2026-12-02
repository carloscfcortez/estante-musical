// Uploaded score images: detect the real format from the file bytes (never trust the name or MIME type)
// and convert HEIC/HEIF (iPhone photos) to JPEG so every browser and the app WebView can show them.

export type ImageKind = { ext: "jpg" | "png" | "webp" | "gif"; mime: string };

const ascii = (b: Uint8Array, from: number, to: number) => Buffer.from(b.subarray(from, to)).toString("latin1");
const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1", "heif"]);

/** Web-friendly image format of these bytes, or null. */
export function imageKind(b: Uint8Array): ImageKind | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return { ext: "png", mime: "image/png" };
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (ascii(b, 0, 4) === "GIF8") return { ext: "gif", mime: "image/gif" };
  return null;
}

/** True for HEIC/HEIF files (ISO-BMFF "ftyp" box with a HEIF brand). */
export function isHeif(b: Uint8Array): boolean {
  return b.length >= 12 && ascii(b, 4, 8) === "ftyp" && HEIF_BRANDS.has(ascii(b, 8, 12));
}

export const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf",
};

/** Normalizes an uploaded image: returns web-friendly bytes and format, or null if it is not a supported image. */
export async function normalizeImage(data: Buffer): Promise<{ data: Buffer; kind: ImageKind } | null> {
  const kind = imageKind(data);
  if (kind) return { data, kind };
  if (!isHeif(data)) return null;
  const { default: convert } = await import("heic-convert");
  const jpeg = await convert({ buffer: data, format: "JPEG", quality: 0.9 });
  return { data: Buffer.from(jpeg as ArrayBuffer), kind: { ext: "jpg", mime: "image/jpeg" } };
}
