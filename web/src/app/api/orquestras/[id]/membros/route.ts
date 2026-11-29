import { route, json, requireMember, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { addInvite, isEmail, normEmail } from "@/lib/invites";

// Adicionar membro por e-mail. Só admin.
// Se já tem conta, entra na hora; senão fica um convite pendente que vale quando a pessoa entrar no app.
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, true);
  const { email: raw } = (await req.json()) as { email?: string };
  const email = normEmail(raw ?? "");
  if (!isEmail(email)) throw new HttpError(400, "Informe um e-mail válido.");

  const u = await one<{ id: string }>("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (u) {
    const added = await one(
      "INSERT INTO memberships (orchestra_id, user_id, role) VALUES ($1,$2,'membro') ON CONFLICT DO NOTHING RETURNING user_id",
      [id, u.id]);
    if (!added) throw new HttpError(409, "Essa pessoa já é membro da orquestra.");
    return json({ status: "adicionado" }, 201);
  }
  await addInvite(id, email, user.id);
  return json({ status: "convidado" }, 201);
});
