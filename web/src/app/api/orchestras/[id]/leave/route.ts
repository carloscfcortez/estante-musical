import { route, json, requireMember, HttpError } from "@/lib/api";
import { sql } from "@/lib/db";

// Leave the orchestra. The owner must transfer ownership (or delete the orchestra) first.
export const POST = route<{ params: Promise<{ id: string }> }>(async (_req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  if (m.role === "owner") throw new HttpError(400, "ownerCannotLeave");
  await sql("DELETE FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [id, user.id]);
  return json({ ok: true });
});
