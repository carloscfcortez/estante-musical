import { route, json, requireMember, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { ASSIGNABLE_ROLES, type Role } from "@/lib/roles";

type Ctx = { params: Promise<{ id: string; userId: string }> };

async function loadTarget(id: string, userId: string, actorId: string) {
  if (userId === actorId) throw new HttpError(400, "cannotChangeOwnRole");
  const t = await one<{ role: string }>("SELECT role FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, userId]);
  if (!t) throw new HttpError(404, "memberNotFound");
  if (t.role === "owner") throw new HttpError(400, "ownerLocked");
  return t;
}

// Change a member's role (admin | librarian | musician). Owner or admin.
export const PATCH = route<Ctx>(async (req, { params }, user) => {
  const { id, userId } = await params;
  await requireMember(id, user.id, "manageMembers");
  const { role } = (await req.json()) as { role?: string };
  if (!ASSIGNABLE_ROLES.includes(role as Role)) throw new HttpError(400, "roleInvalid");
  await loadTarget(id, userId, user.id);
  await one("UPDATE memberships SET role = $3 WHERE orchestra_id = $1 AND user_id = $2", [id, userId, role]);
  return json({ ok: true });
});

// Remove a member. Owner or admin; the owner can't be removed and nobody removes themselves (use leave).
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id, userId } = await params;
  await requireMember(id, user.id, "manageMembers");
  await loadTarget(id, userId, user.id);
  await one("DELETE FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, userId]);
  return json({ ok: true });
});
