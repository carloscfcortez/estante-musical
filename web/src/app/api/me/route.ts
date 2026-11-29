import { route, json, HttpError } from "@/lib/api";
import { sql, getUser } from "@/lib/db";

export const GET = route(async (_req, _ctx, user) => json(await getUser(user.id)));

export const PATCH = route(async (req, _ctx, user) => {
  const b = (await req.json()) as { name?: string; instrument?: string | null };
  if (b.name !== undefined && !b.name.trim()) throw new HttpError(400, "Nome obrigatório.");
  if (b.name !== undefined) await sql("UPDATE users SET name = $1 WHERE id = $2", [b.name.trim(), user.id]);
  if (b.instrument !== undefined) await sql("UPDATE users SET instrument = $1 WHERE id = $2", [b.instrument || null, user.id]);
  return json(await getUser(user.id));
});
