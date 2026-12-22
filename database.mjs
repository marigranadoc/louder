import { DatabaseSync } from "node:sqlite";
import pg from "pg";
import { AsyncLocalStorage } from "node:async_hooks";
const url = process.env.LOUDER_DATABASE_URL;
const context = new AsyncLocalStorage();
const pool = url
  ? new pg.Pool({
      connectionString: url,
      max: 5,
      connectionTimeoutMillis: 10000,
      allowExitOnIdle: true,
    })
  : null;
const db = pool ? null : new DatabaseSync(process.env.DB || "louder.sqlite");
db?.exec(`pragma journal_mode=WAL;
create table if not exists org(id text primary key,data text);
create table if not exists session(id text primary key,org text,email text,until integer);
create table if not exists asset(id text primary key,org text,mime text,body blob);
create table if not exists audio(id text primary key, duration real);
create table if not exists queue(id text primary key,recipient text,message text,sent integer default 0);
create table if not exists code(email text primary key,pin text,at integer,tries integer);`);
async function query(s, args, method) {
  if (db) return db.prepare(s)[method](...args);
  let n = 0;
  const text = s
    .replace(/\?/g, () => "$" + ++n)
    .replace(
      /\b(from|into|update) (org|session|asset|audio|queue|code)\b/gi,
      "$1 louder.$2",
    );
  const result = await (context.getStore() || pool).query(text, args);
  return method === "get" ? result.rows[0] : result.rows;
}
export const sql = (s, ...args) => query(s, args, "run"),
  get = (s, ...args) => query(s, args, "get"),
  all = (s, ...args) => query(s, args, "all");
export async function transaction(org, fn) {
  const client = await pool?.connect();
  try {
    if (client) {
      await client.query("BEGIN");
      await client.query(
        "select pg_advisory_xact_lock(hashtextextended($1,0))",
        [org],
      );
    } else db.exec("BEGIN IMMEDIATE");
    const result = await context.run(client, fn);
    if (client) await client.query("COMMIT");
    else db.exec("COMMIT");
    return result;
  } catch (e) {
    if (client) await client.query("ROLLBACK");
    else db.exec("ROLLBACK");
    throw e;
  } finally {
    client?.release();
  }
}
if (pool) pool.on("error", (err) => console.error("Louder pool", err.code));
