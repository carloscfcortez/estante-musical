import { sql, tx } from "./db";
import { ensureInvites } from "./invites";
import { deletePdf } from "./storage";

export type DeleteAccountResult =
  | { ok: true; deletedOrchestras: number }
  | { ok: false; reason: "notFound" }
  | { ok: false; reason: "ownsOrchestras"; orchestras: string[] };

/**
 * Deletes a user account (Apple guideline 5.1.1(v): deletion must be possible from inside the app).
 *
 * - Orchestras the user owns that still have other members block the deletion: ownership must be
 *   transferred (or the orchestra deleted) first, so nobody loses a group they still use.
 * - Orchestras the user owns alone are deleted with their scores, sources and uploaded PDFs
 *   (same as DELETE /api/orchestras/[id]).
 * - Scores and orchestras the user created in groups that stay are kept and credited to the
 *   orchestra's owner (scores.created_by / orchestras.created_by are NOT NULL foreign keys).
 * - Memberships, favorites, personal collections, recently viewed scores and password resets
 *   go with the user row (ON DELETE CASCADE); pending e-mail invites to the user are removed.
 */
export async function deleteAccount(userId: string, removeFile: (key: string) => Promise<void> = deletePdf): Promise<DeleteAccountResult> {
  await ensureInvites();
  const owned = await sql<{ id: string; name: string; others: number }>(
    `SELECT o.id, o.name,
            (SELECT count(*)::int FROM memberships x WHERE x.orchestra_id = o.id AND x.user_id <> $1) AS others
     FROM memberships m JOIN orchestras o ON o.id = m.orchestra_id
     WHERE m.user_id = $1 AND m.role = 'owner'
     ORDER BY o.name`,
    [userId]);
  const shared = owned.filter((o) => o.others > 0);
  if (shared.length) return { ok: false, reason: "ownsOrchestras", orchestras: shared.map((o) => o.name) };
  const solo = owned.map((o) => o.id);

  const files = await tx(async (q) => {
    const user = (await q("SELECT email FROM users WHERE id = $1 FOR UPDATE", [userId])) as { rows: { email: string }[] };
    if (!user.rows.length) return null;
    const email = user.rows[0].email.toLowerCase();

    const keys = (await q(
      "SELECT file_key FROM scores WHERE orchestra_id = ANY($1::text[]) AND file_key IS NOT NULL", [solo],
    )) as { rows: { file_key: string }[] };
    await q("DELETE FROM sources WHERE orchestra_id = ANY($1::text[])", [solo]); // sources has no FK to orchestras
    await q("DELETE FROM orchestras WHERE id = ANY($1::text[])", [solo]); // memberships, scores, collections and invites cascade

    // Content that stays with other groups: credit it to each orchestra's owner (or another member).
    const heir = `COALESCE(
      (SELECT m.user_id FROM memberships m WHERE m.orchestra_id = $2 AND m.role = 'owner' AND m.user_id <> $1 LIMIT 1),
      (SELECT m.user_id FROM memberships m WHERE m.orchestra_id = $2 AND m.user_id <> $1 ORDER BY m.joined_at LIMIT 1))`;
    const left = (await q(
      `SELECT DISTINCT orchestra_id FROM scores WHERE created_by = $1
       UNION SELECT id FROM orchestras WHERE created_by = $1`, [userId],
    )) as { rows: { orchestra_id: string }[] };
    for (const { orchestra_id } of left.rows) {
      await q(`UPDATE scores SET created_by = ${heir} WHERE created_by = $1 AND orchestra_id = $2`, [userId, orchestra_id]);
      await q(`UPDATE orchestras SET created_by = ${heir} WHERE created_by = $1 AND id = $2`, [userId, orchestra_id]);
    }
    await q("UPDATE sources SET created_by = NULL WHERE created_by = $1", [userId]);

    await q("DELETE FROM orchestra_invites WHERE email = $1", [email]);
    await q("DELETE FROM memberships WHERE user_id = $1", [userId]);
    await q("DELETE FROM password_resets WHERE user_id = $1", [userId]);
    await q("DELETE FROM users WHERE id = $1", [userId]); // favorites, personal collections and views cascade
    return keys.rows.map((r) => r.file_key);
  });
  if (!files) return { ok: false, reason: "notFound" };

  await Promise.allSettled(files.map((k) => removeFile(k)));
  return { ok: true, deletedOrchestras: solo.length };
}
