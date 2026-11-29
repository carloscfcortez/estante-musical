import { route, json, requireMember } from "@/lib/api";
import { normEmail, removeInvite } from "@/lib/invites";

// Cancelar convite pendente: DELETE /api/orchestras/:id/invites?email=...  Só admin.
export const DELETE = route<{ params: Promise<{ id: string }> }>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageMembers");
  const email = normEmail(new URL(req.url).searchParams.get("email") ?? "");
  await removeInvite(id, email);
  return json({ ok: true });
});
