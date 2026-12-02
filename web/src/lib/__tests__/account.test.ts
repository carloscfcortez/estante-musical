import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Runs against a real, disposable Postgres (TEST_DATABASE_URL): the tables are dropped and recreated.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("deleteAccount", () => {
  let client: pg.Pool;
  let deleteAccount: typeof import("../account").deleteAccount;
  const removed: string[] = [];
  const removeFile = async (k: string) => { removed.push(k); };
  const q = (t: string, p: unknown[] = []) => client.query(t, p);
  const count = async (t: string, p: unknown[] = []) => Number((await q(`SELECT count(*) AS n FROM ${t}`, p)).rows[0].n);

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    client = new pg.Pool({ connectionString: url });
    await q(`DROP TABLE IF EXISTS schema_migrations, orchestra_invites, password_resets, score_views, collection_scores,
      collections, score_favorites, scores, memberships, orchestras, users, sources CASCADE`);
    await q(`CREATE TABLE sources (id SERIAL PRIMARY KEY, orchestra_id TEXT NOT NULL, kind TEXT, name TEXT, location TEXT, created_by TEXT)`);
    ({ deleteAccount } = await import("../account"));
    const { ensureSchema } = await import("../db");
    const { ensureInvites } = await import("../invites");
    await ensureSchema();
    await ensureInvites();
  });
  afterAll(async () => {
    await client.end();
    const { pool } = await import("../db");
    await pool.end();
  });

  beforeEach(async () => {
    removed.length = 0;
    await q("TRUNCATE users, orchestras, memberships, scores, sources, orchestra_invites, password_resets CASCADE");
    await q(`INSERT INTO users (id, email) VALUES ('ana','ana@x.test'), ('bia','bia@x.test'), ('caio','caio@x.test')`);
    // Ana owns "Solo" alone; Bia owns "Group" where Ana is a member and created the orchestra and a score.
    await q(`INSERT INTO orchestras (id, name, invite_code, created_by) VALUES ('solo','Solo','AAAAAA','ana'), ('group','Group','BBBBBB','ana')`);
    await q(`INSERT INTO memberships (orchestra_id, user_id, role) VALUES ('solo','ana','owner'), ('group','bia','owner'), ('group','ana','admin')`);
    await q(`INSERT INTO scores (id, orchestra_id, title, source_type, file_key, created_by) VALUES
      ('s1','solo','A','pdf','k/solo.pdf','ana'), ('s2','group','B','pdf','k/group.pdf','ana')`);
    await q(`INSERT INTO sources (orchestra_id, kind, name, location, created_by) VALUES ('solo','website','x','y','ana'), ('group','website','x','y','ana')`);
    await q(`INSERT INTO score_favorites (user_id, score_id) VALUES ('ana','s2')`);
    await q(`INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ('h','ana', now())`);
    await q(`INSERT INTO orchestra_invites (orchestra_id, email, invited_by) VALUES ('group','ana@x.test','bia'), ('group','caio@x.test','ana')`);
  });

  it("deletes the user, their solo orchestras and files, and keeps shared content", async () => {
    expect(await deleteAccount("ana", removeFile)).toEqual({ ok: true, deletedOrchestras: 1 });
    expect(await count("users WHERE id = 'ana'")).toBe(0);
    expect(await count("orchestras WHERE id = 'solo'")).toBe(0);
    expect(await count("sources WHERE orchestra_id = 'solo'")).toBe(0);
    expect(removed).toEqual(["k/solo.pdf"]);
    // The shared orchestra and its score stay, credited to the owner.
    expect((await q("SELECT created_by FROM orchestras WHERE id = 'group'")).rows[0].created_by).toBe("bia");
    expect((await q("SELECT created_by FROM scores WHERE id = 's2'")).rows[0].created_by).toBe("bia");
    expect((await q("SELECT created_by FROM sources WHERE orchestra_id = 'group'")).rows[0].created_by).toBeNull();
    expect(await count("memberships WHERE user_id = 'ana'")).toBe(0);
    expect(await count("score_favorites WHERE user_id = 'ana'")).toBe(0);
    expect(await count("password_resets")).toBe(0);
    expect(await count("orchestra_invites WHERE email = 'ana@x.test'")).toBe(0);
    expect((await q("SELECT invited_by FROM orchestra_invites WHERE email = 'caio@x.test'")).rows[0].invited_by).toBeNull();
  });

  it("refuses while the user owns an orchestra with other members", async () => {
    expect(await deleteAccount("bia", removeFile)).toEqual({ ok: false, reason: "ownsOrchestras", orchestras: ["Group"] });
    expect(await count("users WHERE id = 'bia'")).toBe(1);
    expect(removed).toEqual([]);
  });

  it("reports an unknown user", async () => {
    expect(await deleteAccount("nobody", removeFile)).toEqual({ ok: false, reason: "notFound" });
  });
});
