import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import pg from 'pg';

const { Pool } = pg;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localRoot = path.join(root, '.local');
const dataDir = path.resolve(process.env.PGLITE_DATA_DIR ?? path.join(localRoot, 'pglite'));
const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? path.join(localRoot, 'media'));
const port = Number(process.env.PGLITE_PORT ?? '54329');
const host = '127.0.0.1';
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('PGLITE_PORT must be a valid TCP port.');

await mkdir(localRoot, { recursive: true });
await mkdir(mediaRoot, { recursive: true, mode: 0o700 });
const databaseUrl = `postgresql://postgres:postgres@${host}:${port}/postgres?schema=public&connection_limit=1`;
const db = await PGlite.create({ dataDir });
const server = new PGLiteSocketServer({ db, port, host, maxConnections: 1 });
let child;
let stopped = false;

async function stop() {
  if (stopped) return;
  stopped = true;
  if (child && child.exitCode === null) {
    try {
      if (child.pid && process.platform !== 'win32') process.kill(-child.pid, 'SIGTERM');
      else child.kill('SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  }
  await server.stop().catch(() => undefined);
  await db.close().catch(() => undefined);
}

process.once('SIGINT', () => { void stop(); });
process.once('SIGTERM', () => { void stop(); });

async function applyLocalMigrations() {
  const pool = new Pool({ connectionString: databaseUrl, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    await pool.query('SELECT 1');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
        "id" VARCHAR(36) NOT NULL PRIMARY KEY,
        "checksum" VARCHAR(64) NOT NULL,
        "finished_at" TIMESTAMPTZ,
        "migration_name" VARCHAR(255) NOT NULL,
        "logs" TEXT,
        "rolled_back_at" TIMESTAMPTZ,
        "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "applied_steps_count" INTEGER NOT NULL DEFAULT 0
      )
    `);
    const migrationRoot = path.join(root, 'apps/api/prisma/migrations');
    const entries = (await readdir(migrationRoot, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    for (const name of entries) {
      const sqlPath = path.join(migrationRoot, name, 'migration.sql');
      const sql = await readFile(sqlPath, 'utf8');
      const applied = await pool.query('SELECT 1 FROM "_prisma_migrations" WHERE "migration_name" = $1 AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL', [name]);
      if (applied.rowCount) continue;
      console.log(`Applying local migration ${name}…`);
      await pool.query('BEGIN');
      try {
        await pool.query(sql);
        await pool.query(
          'INSERT INTO "_prisma_migrations" ("id", "checksum", "migration_name", "finished_at", "applied_steps_count") VALUES ($1, $2, $3, now(), 1)',
          [randomUUID(), createHash('sha256').update(sql).digest('hex'), name],
        );
        await pool.query('COMMIT');
      } catch (error) {
        await pool.query('ROLLBACK').catch(() => undefined);
        throw error;
      }
    }
  } finally {
    await pool.end();
  }
}

function runNpm(args, env) {
  return new Promise((resolve, reject) => {
    child = spawn('npm', args, {
      cwd: root,
      env,
      stdio: 'inherit',
      detached: process.platform !== 'win32',
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      child = undefined;
      if (signal && !stopped) reject(new Error(`npm run ${args.join(' ')} ended from signal ${signal}.`));
      else resolve(code ?? 1);
    });
  });
}

try {
  await server.start();
  console.log(`Local PGlite database listening only on ${host}:${port} (one connection; demo/dev use only).`);
  await applyLocalMigrations();
  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
    MEDIA_ROOT: mediaRoot,
    API_HOST: '0.0.0.0',
    API_PORT: process.env.API_PORT ?? '3001',
    API_INTERNAL_ORIGIN: process.env.API_INTERNAL_ORIGIN ?? 'http://127.0.0.1:3001',
    DEMO_MODE: 'true',
    NODE_ENV: 'development',
  };
  const seedCode = await runNpm(['run', 'db:seed', '--workspace', '@the-store/api'], env);
  if (seedCode !== 0) throw new Error(`Synthetic catalog seed exited with code ${seedCode}.`);
  console.log('Starting the catalog API and Persian web storefront. Press Ctrl+C to stop.');
  const devCode = await runNpm(['run', 'dev'], env);
  if (devCode !== 0 && !stopped) throw new Error(`Application dev servers exited with code ${devCode}.`);
} catch (error) {
  if (!stopped) {
    console.error('Local catalog demo failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  }
} finally {
  await stop();
}
