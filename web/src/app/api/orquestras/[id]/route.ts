import { route, json, requireMember } from "@/lib/api";
import { one, sql } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  const o = await one("SELECT id, name, description, invite_code FROM orchestras WHERE id = $1", [id]);
  const members = await sql(
    `SELECT u.id, u.name, u.email, u.image, u.instrument, m.role FROM memberships m
     JOIN users u ON u.id = m.user_id WHERE m.orchestra_id = $1 ORDER BY m.role, lower(u.name)`,
    [id]
  );
  return json({ ...o, role: m.role, members });
});

// Sair da orquestra
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id);
  await sql("DELETE FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, user.id]);
  return json({ ok: true });
});
