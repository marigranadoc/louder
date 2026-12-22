import { DatabaseSync } from "node:sqlite";
import pg from "pg";
import { AsyncLocalStorage } from "node:async_hooks";
const url = process.env.LOUDER_DATABASE_URL;
const context = new AsyncLocalStorage();
// Supabase Root 2021 CA, published at https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
const ca =
  "-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----\n";
function options(uri) {
  const parsed = new URL(uri);
  if (!parsed.hostname.endsWith(".pooler.supabase.com"))
    return { connectionString: uri };
  parsed.searchParams.delete("sslmode");
  return {
    connectionString: parsed.href,
    ssl: { ca, rejectUnauthorized: true, servername: parsed.hostname },
  };
}
const pool = url
  ? new pg.Pool({
      ...options(url),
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
