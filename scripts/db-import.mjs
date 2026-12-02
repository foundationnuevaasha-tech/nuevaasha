// One-time setup: create the app_documents table and copy data/cms.json and data/auth.json into it.
// Usage: npm run db:import            (skips documents already in the database)
//        npm run db:import -- --force (overwrites them with the local files)
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from '@neondatabase/serverless';

for (const f of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(f);
  } catch {
    /* optional */
  }
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (add it to .env.local).');
  process.exit(1);
}
const force = process.argv.includes('--force');
const dataDir = process.env.DATA_DIR ?? join(process.cwd(), 'data');
const pool = new Pool({ connectionString: url });

try {
  const sql = await readFile(join(process.cwd(), 'db', 'app-documents.sql'), 'utf8');
  await pool.query(sql);
  console.log('Table app_documents is ready.');

  for (const key of ['cms', 'auth']) {
    let json;
    try {
      json = JSON.parse(await readFile(join(dataDir, `${key}.json`), 'utf8'));
    } catch {
      console.log(`- ${key}: no data/${key}.json, skipped`);
      continue;
    }
    const { rowCount } = await pool.query(
      `insert into app_documents (key, data) values ($1, $2::jsonb)
       on conflict (key) do ${force ? 'update set data = excluded.data, updated_at = now()' : 'nothing'}`,
      [key, JSON.stringify(json)],
    );
    console.log(`- ${key}: ${rowCount ? 'imported' : 'already in database, kept (use --force to overwrite)'}`);
  }
} finally {
  await pool.end();
}
