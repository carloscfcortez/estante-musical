import { route, json, requireMember, HttpError } from "@/lib/api";
import { one, tx } from "@/lib/db";

// Transfer ownership to another member. The previous owner becomes admin. Owner only.
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "transferOwnership");
  const { userId } = (await req.json()) as { userId?: string };
  if (!userId || userId === user.id) throw new HttpError(400, "chooseAnotherMember");
  const target = await one("SELECT 1 FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, userId]);
  if (!target) throw new HttpError(404, "memberNotFound");
  await tx(async (q) => {
    await q("UPDATE memberships SET role = 'admin' WHERE orchestra_id = $1 AND user_id = $2", [id, user.id]);
    await q("UPDATE memberships SET role = 'owner' WHERE orchestra_id = $1 AND user_id = $2", [id, userId]);
  });
  return json({ ok: true });
});
