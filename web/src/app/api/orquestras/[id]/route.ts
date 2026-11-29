import { route, json, requireMember, HttpError } from "@/lib/api";
import { one, sql } from "@/lib/db";
import { listInvites } from "@/lib/invites";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  const o = await one("SELECT id, name, description, invite_code, created_by FROM orchestras WHERE id = $1", [id]);
  const members = await sql(
    `SELECT u.id, u.name, u.email, u.image, u.instrument, m.role FROM memberships m
     JOIN users u ON u.id = m.user_id WHERE m.orchestra_id = $1 ORDER BY m.role, lower(u.name)`,
    [id]
  );
  const invites = m.role === "admin" ? await listInvites(id) : [];
  return json({ ...o, role: m.role, members, invites });
});

// Alterar nome/descrição. Só admin.
export const PATCH = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, true);
  const b = (await req.json()) as { name?: string; description?: string | null };
  if (b.name !== undefined) {
    const name = b.name.trim();
    if (!name) throw new HttpError(400, "Informe o nome da orquestra.");
    if (name.length > 120) throw new HttpError(400, "Nome muito longo.");
    await sql("UPDATE orchestras SET name = $1 WHERE id = $2", [name, id]);
  }
  if (b.description !== undefined) {
    await sql("UPDATE orchestras SET description = $1 WHERE id = $2", [b.description?.trim() || null, id]);
  }
  return json(await one("SELECT id, name, description FROM orchestras WHERE id = $1", [id]));
});

// Sair da orquestra
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  if (m.role === "admin") {
    const r = await one<{ n: number }>("SELECT COUNT(*)::int AS n FROM memberships WHERE orchestra_id = $1 AND role = 'admin'", [id]);
    if ((r?.n ?? 0) <= 1) throw new HttpError(400, "Você é o único administrador e não pode sair da orquestra.");
  }
  await sql("DELETE FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, user.id]);
  return json({ ok: true });
});
