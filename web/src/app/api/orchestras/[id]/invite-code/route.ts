import { route, json, requireMember } from "@/lib/api";
import { sql, newInviteCode } from "@/lib/db";

// Gera um novo código de convite (invalida o anterior). Só admin.
export const POST = route<{ params: Promise<{ id: string }> }>(async (_req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageMembers");
  const code = newInviteCode();
  await sql("UPDATE orchestras SET invite_code = $1 WHERE id = $2", [code, id]);
  return json({ invite_code: code });
});
