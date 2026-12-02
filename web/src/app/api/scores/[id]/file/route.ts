import { route, requireMember, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { getFile } from "@/lib/storage";
import { MIME_BY_EXT } from "@/lib/images";

// Entrega o arquivo só para membros da orquestra (o bucket do Firebase fica privado).
// PDF: o arquivo. Imagens: ?page=1..N (padrão 1).
export const GET = route<{ params: Promise<{ id: string }> }>(async (req, { params }, user) => {
  const { id } = await params;
  const s = await one<{ orchestra_id: string; file_key: string | null; file_name: string | null; page_keys: string[] | null }>(
    "SELECT orchestra_id, file_key, file_name, page_keys FROM scores WHERE id = $1",
    [id]
  );
  if (!s?.file_key) throw new HttpError(404, "fileNotFound");
  await requireMember(s.orchestra_id, user.id);
  let key = s.file_key;
  if (s.page_keys?.length) {
    const page = parseInt(new URL(req.url).searchParams.get("page") ?? "1", 10) || 1;
    key = s.page_keys[page - 1];
    if (!key) throw new HttpError(404, "fileNotFound");
  }
  const ext = key.split(".").pop()?.toLowerCase() ?? "pdf";
  const type = MIME_BY_EXT[ext] ?? "application/octet-stream";
  const base = (s.file_name ?? "partitura").replace(/\.[a-z0-9]+$/i, "");
  const name = s.page_keys && s.page_keys.length > 1 ? `${base}-${key.match(/page-(\d+)/)?.[1] ?? 1}.${ext}` : `${base}.${ext}`;
  const buf = await getFile(key);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `inline; filename="${encodeURIComponent(name)}"`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
