import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Durable JSON-document storage in Postgres (Neon), used when DATABASE_URL is set.
 * Needed on serverless hosts such as Vercel, where the local disk is read-only and wiped.
 * One row per document ("cms", "auth") in the `app_documents` table (see db/app-documents.sql).
 * Without DATABASE_URL the stores fall back to JSON files in DATA_DIR (local development).
 *
 * Uses Neon's HTTP query mode (plain HTTPS, no WebSocket), which works from any network and
 * suits serverless functions. Writes use optimistic concurrency: a save only lands if the row
 * hasn't changed since it was read; otherwise it re-reads and retries.
 */

// Read lazily: server.ts loads .env.local after this module has been imported.
export const useDb = () => !!process.env["DATABASE_URL"];

let sqlFn: NeonQueryFunction<false, false> | null = null;
let sqlUrl = "";
function sql(): NeonQueryFunction<false, false> {
  const url = process.env["DATABASE_URL"] ?? "";
  if (!sqlFn || sqlUrl !== url) {
    sqlFn = neon(url);
    sqlUrl = url;
  }
  return sqlFn;
}

type Row = { data: unknown; version: string };

async function readRow(key: string): Promise<Row | null> {
  // updated_at as text so the version comparison below is exact (no Date rounding).
  const rows = (await sql().query("select data, updated_at::text as version from app_documents where key = $1", [key])) as Row[];
  return rows[0] ?? null;
}

/** The stored document, or null if it has never been saved. */
export async function loadDoc(key: string): Promise<unknown | null> {
  return (await readRow(key))?.data ?? null;
}

const MAX_ATTEMPTS = 5;

/**
 * Read-modify-write. If another server instance saved the same document in between, the
 * update matches no row and the whole read-modify-write is retried on the fresh copy.
 */
export async function updateDoc<D, R>(key: string, fn: (raw: unknown | null) => Promise<[D, R]> | [D, R]): Promise<R> {
  for (let attempt = 1; ; attempt++) {
    const row = await readRow(key);
    // fn mutates the object it is given, so hand it a copy in case this attempt has to be retried.
    const [doc, result] = await fn(row ? structuredClone(row.data) : null);
    const json = JSON.stringify(doc);
    const saved = row
      ? await sql().query(
          "update app_documents set data = $2::jsonb, updated_at = now() where key = $1 and updated_at::text = $3 returning key",
          [key, json, row.version],
        )
      : await sql().query(
          "insert into app_documents (key, data, updated_at) values ($1, $2::jsonb, now()) on conflict (key) do nothing returning key",
          [key, json],
        );
    if ((saved as unknown[]).length) return result;
    if (attempt >= MAX_ATTEMPTS) throw new Error(`Could not save "${key}": it kept changing during the save. Please try again.`);
  }
}
