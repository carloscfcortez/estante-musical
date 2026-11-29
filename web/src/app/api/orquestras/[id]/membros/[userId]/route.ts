import { route, json, requireMember, HttpError } from "@/lib/api";
import { one } from "@/lib/db";

// Remover membro. Só admin; não remove a si mesmo (use "Sair") nem quem criou a orquestra.
export const DELETE = route<{ params: Promise<{ id: string; userId: string }> }>(async (_req, { params }, user) => {
  const { id, userId } = await params;
  await requireMember(id, user.id, true);
  if (userId === user.id) throw new HttpError(400, "Para sair da orquestra, use a opção Sair.");
  const o = await one<{ created_by: string }>("SELECT created_by FROM orchestras WHERE id = $1", [id]);
  if (o?.created_by === userId) throw new HttpError(400, "Quem criou a orquestra não pode ser removido.");
  const r = await one("DELETE FROM memberships WHERE orchestra_id = $1 AND user_id = $2 RETURNING user_id", [id, userId]);
  if (!r) throw new HttpError(404, "Membro não encontrado.");
  return json({ ok: true });
});
