import { route, json, requireMember, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { addInvite, isEmail, listInvites, normEmail } from "@/lib/invites";
import { assertCanAddMembers } from "@/lib/subscription";

// Adicionar membro por e-mail. Só admin.
// Se já tem conta, entra na hora; senão fica um convite pendente que vale quando a pessoa entrar no app.
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageMembers");
  const { email: raw } = (await req.json()) as { email?: string };
  const email = normEmail(raw ?? "");
  if (!isEmail(email)) throw new HttpError(400, "emailInvalid");

  const u = await one<{ id: string }>("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (u && (await one("SELECT 1 FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, u.id])))
    throw new HttpError(409, "alreadyMember");
  // a repeated invite does not take another seat
  if (!(await listInvites(id)).some((i) => i.email === email)) await assertCanAddMembers(id);
  if (u) {
    const added = await one(
      "INSERT INTO memberships (orchestra_id, user_id, role) VALUES ($1,$2,'musician') ON CONFLICT DO NOTHING RETURNING user_id",
      [id, u.id]);
    if (!added) throw new HttpError(409, "alreadyMember");
    return json({ status: "added" }, 201);
  }
  await addInvite(id, email, user.id);
  return json({ status: "invited" }, 201);
});
