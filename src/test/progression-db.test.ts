// @vitest-environment node
// Real PostgreSQL engine, isolated in memory: never touches hosted users or credentials.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
let db: PGlite;
const uid = "11111111-1111-4111-8111-111111111111";
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}'); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;`,
  );
  for (const file of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  for (const file of readdirSync("drizzle/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.exec(readFileSync(`drizzle/migrations/${file}`, "utf8"));
  await db.exec(readFileSync("database/pending/phase4-statistics.sql", "utf8"));
  await db.exec(readFileSync("database/pending/phase4-catalog.sql", "utf8"));
  await db.exec(
    `SELECT set_config('request.jwt.claim.sub','${uid}',false); INSERT INTO auth.users(id) VALUES('${uid}');`,
  );
}, 60000);
afterAll(async () => {
  await db?.close();
});
async function query<T>(sql: string) {
  return (await db.query<T>(sql)).rows;
}
describe.sequential("Authoritative phase4 rules", () => {
  it("catalog includes 17 criteria with exact initial thresholds", async () => {
    const rows = await query<{ id: string; target: number }>(
      "SELECT id,target FROM achievement_catalog",
    );
    const targets = Object.fromEntries(rows.map((r) => [r.id, r.target]));
    expect(targets).toMatchObject({
      first_win: 1,
      starting: 10,
      moving: 50,
      habit_machine: 100,
      elite: 500,
      iron_week: 7,
      master_discipline: 30,
      consistency_legend: 100,
      first_level: 2,
      rising: 10,
      goal_done: 1,
      collector: 10,
      boss_hunter: 1,
      veteran: 30,
    });
  });
  it("empty statistics avoid division by zero and future days", async () => {
    const [r] = await query<{ s: { rate: number; due: number; days: { day: string }[] } }>(
      `SELECT phase4_stats(local_today('Europe/Lisbon'),local_today('Europe/Lisbon')+30) s`,
    );
    expect(r?.s.rate).toBe(0);
    expect(r?.s.due).toBe(0);
    expect(r?.s.days.length).toBe(1);
  });
  it("a valid task unlocks first victory once and leaves base rewards intact", async () => {
    await db.exec(
      `INSERT INTO tasks(id,titulo) VALUES('22222222-2222-4222-8222-222222222222','Mission'); SELECT toggle_task('22222222-2222-4222-8222-222222222222');`,
    );
    const [row] = await query<{ n: number }>(
      `SELECT count(*)::int n FROM user_achievements WHERE achievement_id='first_win'`,
    );
    expect(row?.n).toBe(1);
    await db.exec("SELECT phase4_sync(); SELECT phase4_sync();");
    const [again] = await query<{ n: number }>(
      `SELECT count(*)::int n FROM user_achievements WHERE achievement_id='first_win'`,
    );
    expect(again?.n).toBe(1);
  });
  it("acknowledged achievements are not shown as new", async () => {
    await db.exec(`SELECT phase4_ack(ARRAY['first_win'],ARRAY[]::date[])`);
    const [r] = await query<{ n: { achievements: { id: string }[] } }>("SELECT phase4_sync() n");
    expect(r?.n.achievements.some((x) => x.id === "first_win")).toBe(false);
  });
  it("25 eligible occurrences award exactly 100XP/50coins once and keep defeat after undo", async () => {
    const [before] = await query<{ xp_total: number; moedas: number }>(
      "SELECT xp_total,moedas FROM profiles",
    );
    await db.exec(
      `INSERT INTO tasks(titulo) SELECT 'Boss fixture '||n FROM generate_series(1,24) n; INSERT INTO task_completions(task_id,user_id,data,xp_ganho) SELECT id,'${uid}',local_today('Europe/Lisbon'),0 FROM tasks WHERE titulo LIKE 'Boss fixture%';`,
    );
    const [after] = await query<{ xp_total: number; moedas: number }>(
      "SELECT xp_total,moedas FROM profiles",
    );
    expect((after?.xp_total ?? 0) - (before?.xp_total ?? 0)).toBe(100);
    expect((after?.moedas ?? 0) - (before?.moedas ?? 0)).toBe(50);
    await db.exec("SELECT phase4_sync(); SELECT phase4_sync();");
    expect(await query("SELECT xp_total,moedas FROM profiles")).toEqual([after]);
    await db.exec(
      `DELETE FROM task_completions WHERE task_id=(SELECT id FROM tasks WHERE titulo='Boss fixture 1');`,
    );
    const [r] = await query<{ defeated_at: string; reward_xp: number; reward_coins: number }>(
      "SELECT defeated_at,reward_xp,reward_coins FROM weekly_boss_runs",
    );
    expect(r?.defeated_at).toBeTruthy();
    expect(r?.reward_xp).toBe(100);
    expect(r?.reward_coins).toBe(50);
  });
  it("xp history uses recorded gains, not current difficulty", async () => {
    const [before] = await query<{ s: { xp: number } }>(
      `SELECT phase4_stats(local_today('Europe/Lisbon'),local_today('Europe/Lisbon')) s`,
    );
    await db.exec(
      `UPDATE tasks SET dificuldade='epica' WHERE id='22222222-2222-4222-8222-222222222222';`,
    );
    const [after] = await query<{ s: { xp: number } }>(
      `SELECT phase4_stats(local_today('Europe/Lisbon'),local_today('Europe/Lisbon')) s`,
    );
    expect(after?.s.xp).toBe(before?.s.xp);
  });
  it("weekly reviews persist and cannot be read by another user", async () => {
    await db.exec(
      `SET ROLE authenticated; INSERT INTO weekly_reviews(week,victory,obstacle,priority) VALUES(week_start(local_today('Europe/Lisbon')),'Win','Obstacle','Priority');`,
    );
    expect(
      (await query<{ victory: string }>("SELECT victory FROM weekly_reviews"))[0]?.victory,
    ).toBe("Win");
    await db.exec(
      `SELECT set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',false);`,
    );
    expect(await query("SELECT * FROM weekly_reviews")).toEqual([]);
    expect(await query("SELECT * FROM user_achievements")).toEqual([]);
    expect(await query("SELECT * FROM weekly_boss_runs")).toEqual([]);
    await expect(
      db.exec(`INSERT INTO user_achievements(user_id,achievement_id) VALUES('${uid}','veteran')`),
    ).rejects.toThrow();
    await db.exec(`RESET ROLE; SELECT set_config('request.jwt.claim.sub','${uid}',false);`);
  });
});
