import { route, requireMember, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { getPdf } from "@/lib/storage";

// Entrega o PDF só para membros da orquestra (o bucket do Firebase fica privado).
export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }, user) => {
  const { id } = await params;
  const s = await one<{ orchestra_id: string; file_key: string | null; file_name: string | null }>(
    "SELECT orchestra_id, file_key, file_name FROM scores WHERE id = $1",
    [id]
  );
  if (!s?.file_key) throw new HttpError(404, "Arquivo não encontrado.");
  await requireMember(s.orchestra_id, user.id);
  const buf = await getPdf(s.file_key);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${encodeURIComponent(s.file_name ?? "partitura.pdf")}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
});
