// Detecta o tipo de fonte de um link e gera a URL de visualização.
export function driveFileId(url: string): string | null {
  const m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || url.match(/[?&]id=([\w-]+)/);
  return m && /google\.com/.test(url) ? m[1] : null;
}

export function classifyUrl(url: string): "drive" | "site" {
  return /(drive|docs)\.google\.com/.test(url) ? "drive" : "site";
}

export function embedUrl(sourceType: string, url: string): string | null {
  if (sourceType === "drive") {
    const id = driveFileId(url);
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }
  return null;
}
