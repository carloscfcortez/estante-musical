import { route, json, HttpError } from "@/lib/api";
import { one, sql } from "@/lib/db";

export const POST = route(async (req, _ctx, user) => {
  const { code } = (await req.json()) as { code?: string };
  const o = await one<{ id: string }>("SELECT id FROM orchestras WHERE invite_code = $1", [(code ?? "").trim().toUpperCase()]);
  if (!o) throw new HttpError(404, "Código de convite inválido.");
  await sql("INSERT INTO memberships (orchestra_id, user_id, role) VALUES ($1,$2,'membro') ON CONFLICT DO NOTHING", [o.id, user.id]);
  return json({ id: o.id });
});
