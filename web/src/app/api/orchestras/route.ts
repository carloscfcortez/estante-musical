import { route, json, HttpError } from "@/lib/api";
import { sql, tx, newId, newInviteCode } from "@/lib/db";
import { claimInvites } from "@/lib/invites";
import { PRICING_ENABLED } from "@/lib/features";
import { assertCanCreateOrchestra } from "@/lib/subscription";

export const GET = route(async (_req, _ctx, user) => {
  await claimInvites(user.id); // convites por e-mail viram participação
  return json(
    await sql(
      `SELECT o.id, o.name, o.description, m.role,
        (SELECT COUNT(*)::int FROM memberships WHERE orchestra_id = o.id) AS members,
        (SELECT COUNT(*)::int FROM scores WHERE orchestra_id = o.id) AS scores,
        o.plan
       FROM orchestras o JOIN memberships m ON m.orchestra_id = o.id
       WHERE m.user_id = $1 ORDER BY lower(o.name)`,
      [user.id]
    )
  );
});

export const POST = route(async (req, _ctx, user) => {
  const b = (await req.json()) as { name?: string; description?: string };
  const name = b.name?.trim();
  if (!name) throw new HttpError(400, "orchestraNameRequired");
  await assertCanCreateOrchestra(user.id);
  const id = newId();
  await tx(async (q) => {
    await q("INSERT INTO orchestras (id, name, description, invite_code, created_by, plan, plan_source) VALUES ($1,$2,$3,$4,$5,'free',$6)", [
      // flag off: plan_source NULL, so the orchestra is grandfathered when plans are turned on
      id, name, b.description?.trim() || null, newInviteCode(), user.id, PRICING_ENABLED ? "default" : null,
    ]);
    await q("INSERT INTO memberships (orchestra_id, user_id, role) VALUES ($1,$2,'owner')", [id, user.id]);
  });
  return json({ id }, 201);
});
