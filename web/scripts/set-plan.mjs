// Marks an orchestra as Pro or Free by hand (no payment involved).
//   npm run plan:set -- <orchestra id | invite code> <pro|free>
//   npm run plan:set -- --list            (orchestras with plan, members and storage)
// Reads DATABASE_URL from .env.local. Only changes the "plan" columns of one orchestra.
import pg from "pg";

const [arg, plan] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL não definido (web/.env.local)"); process.exit(1); }
const pool = new pg.Pool({ connectionString: url, ssl: /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined });

try {
  if (!arg || arg === "--list") {
    const { rows } = await pool.query(`
      SELECT o.id, o.invite_code, o.name, o.plan, o.plan_source,
        (SELECT COUNT(*)::int FROM memberships WHERE orchestra_id = o.id) AS members,
        round(COALESCE((SELECT SUM(file_size) FROM scores WHERE orchestra_id = o.id), 0) / 1048576.0, 1) AS storage_mb
      FROM orchestras o ORDER BY o.created_at`);
    console.table(rows);
  } else {
    if (plan !== "pro" && plan !== "free") { console.error("Uso: npm run plan:set -- <id|código> <pro|free>"); process.exit(1); }
    const { rows } = await pool.query(
      `UPDATE orchestras SET plan = $2, plan_source = $3, plan_updated_at = now()
       WHERE id = $1 OR invite_code = upper($1) RETURNING id, name, plan, plan_source`,
      [arg, plan, plan === "pro" ? "manual" : "default"]);
    if (!rows.length) { console.error(`Orquestra não encontrada: ${arg}`); process.exit(1); }
    console.table(rows);
  }
} finally {
  await pool.end();
}
