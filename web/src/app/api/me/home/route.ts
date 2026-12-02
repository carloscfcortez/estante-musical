import { route, json } from "@/lib/api";
import { sql } from "@/lib/db";

// Tela inicial: partituras abertas recentemente, favoritas e coleções do usuário,
// só das orquestras de que ele ainda participa.
const SCORE_COLS = `s.id, s.title, s.hymn_number, s.instrument, s.instrument_key, s.part, s.source_type, s.orchestra_id, o.name AS orchestra_name`;

export const GET = route(async (_req, _ctx, user) => {
  const [recent, favorites, collections] = await Promise.all([
    sql(
      `SELECT ${SCORE_COLS}, v.viewed_at AS at FROM score_views v
       JOIN scores s ON s.id = v.score_id
       JOIN orchestras o ON o.id = s.orchestra_id
       JOIN memberships m ON m.orchestra_id = s.orchestra_id AND m.user_id = v.user_id
       WHERE v.user_id = $1 ORDER BY v.viewed_at DESC LIMIT 12`, [user.id]),
    sql(
      `SELECT ${SCORE_COLS}, f.created_at AS at FROM score_favorites f
       JOIN scores s ON s.id = f.score_id
       JOIN orchestras o ON o.id = s.orchestra_id
       JOIN memberships m ON m.orchestra_id = s.orchestra_id AND m.user_id = f.user_id
       WHERE f.user_id = $1 ORDER BY f.created_at DESC LIMIT 30`, [user.id]),
    sql(
      `SELECT c.id, c.name, c.owner_id IS NULL AS shared, c.orchestra_id, o.name AS orchestra_name,
              (SELECT count(*)::int FROM collection_scores cs WHERE cs.collection_id = c.id) AS score_count
       FROM collections c
       JOIN orchestras o ON o.id = c.orchestra_id
       JOIN memberships m ON m.orchestra_id = c.orchestra_id AND m.user_id = $1
       WHERE c.owner_id IS NULL OR c.owner_id = $1
       ORDER BY (c.owner_id IS NULL), lower(c.name) LIMIT 24`, [user.id]),
  ]);
  return json({ recent, favorites, collections });
});
