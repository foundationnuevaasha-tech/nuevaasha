import { Pool } from "@neondatabase/serverless";

/**
 * Durable JSON-document storage in Postgres (Neon), used when DATABASE_URL is set.
 * Needed on serverless hosts such as Vercel, where the local disk is read-only and wiped.
 * One row per document ("cms", "auth") in the `app_documents` table (see db/app-documents.sql).
 * Without DATABASE_URL the stores fall back to JSON files in DATA_DIR (local development).
 */
// Read lazily: server.ts loads .env.local after this module has been imported.
export const useDb = () => !!process.env["DATABASE_URL"];

let pool: Pool | null = null;
const getPool = () => (pool ??= new Pool({ connectionString: process.env["DATABASE_URL"] }));

/** The stored document, or null if it has never been saved. */
export async function loadDoc(key: string): Promise<unknown | null> {
  const { rows } = await getPool().query("select data from app_documents where key = $1", [key]);
  return rows[0]?.data ?? null;
}

/**
 * Read-modify-write in one transaction. The advisory lock serialises writers across every
 * serverless instance, so two concurrent saves can't overwrite each other.
 */
export async function updateDoc<D, R>(key: string, fn: (raw: unknown | null) => Promise<[D, R]> | [D, R]): Promise<R> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [key]);
    const { rows } = await client.query("select data from app_documents where key = $1", [key]);
    const [doc, result] = await fn(rows[0]?.data ?? null);
    await client.query(
      `insert into app_documents (key, data, updated_at) values ($1, $2::jsonb, now())
       on conflict (key) do update set data = excluded.data, updated_at = now()`,
      [key, JSON.stringify(doc)],
    );
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
