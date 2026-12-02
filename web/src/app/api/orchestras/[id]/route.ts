import { route, json, requireMember, HttpError } from "@/lib/api";
import { one, sql } from "@/lib/db";
import { listInvites } from "@/lib/invites";
import { can, permissionsFor, roleRank } from "@/lib/roles";
import { deletePdf } from "@/lib/storage";
import { planInfo } from "@/lib/subscription";
import { billingEnabled } from "@/lib/billing";
import { PRICING_ENABLED } from "@/lib/features";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  const o = await one("SELECT id, name, description, invite_code, created_by FROM orchestras WHERE id = $1", [id]);
  const members = await sql<{ name: string | null; role: string }>(
    `SELECT u.id, u.name, u.email, u.image, u.instrument, m.role FROM memberships m
     JOIN users u ON u.id = m.user_id WHERE m.orchestra_id = $1`,
    [id]
  );
  members.sort((a, b) => roleRank(a.role) - roleRank(b.role) || (a.name ?? "").localeCompare(b.name ?? "", "pt-BR"));
  const invites = can(m.role, "manageMembers") ? await listInvites(id) : [];
  return json({ ...o, role: m.role, permissions: permissionsFor(m.role), members, invites,
    ...(PRICING_ENABLED ? { plan: await planInfo(id), billing: billingEnabled() } : {}) });
});

// Rename / change description. Owner or admin.
export const PATCH = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageOrchestra");
  const b = (await req.json()) as { name?: string; description?: string | null };
  if (b.name !== undefined) {
    const name = b.name.trim();
    if (!name) throw new HttpError(400, "orchestraNameRequired");
    if (name.length > 120) throw new HttpError(400, "nameTooLong");
    await sql("UPDATE orchestras SET name = $1 WHERE id = $2", [name, id]);
  }
  if (b.description !== undefined) {
    await sql("UPDATE orchestras SET description = $1 WHERE id = $2", [b.description?.trim() || null, id]);
  }
  return json(await one("SELECT id, name, description FROM orchestras WHERE id = $1", [id]));
});

// Delete the orchestra with its scores, sources and uploaded files. Owner only.
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "deleteOrchestra");
  const files = await sql<{ file_key: string }>("SELECT file_key FROM scores WHERE orchestra_id = $1 AND file_key IS NOT NULL", [id]);
  await sql("DELETE FROM sources WHERE orchestra_id = $1", [id]); // sources has no FK to orchestras
  await sql("DELETE FROM orchestras WHERE id = $1", [id]); // memberships, scores and invites cascade
  await Promise.allSettled(files.map((f) => deletePdf(f.file_key)));
  return json({ ok: true });
});
