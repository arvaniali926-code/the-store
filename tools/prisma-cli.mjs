import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiRoot = path.join(root, 'apps', 'api');
const prismaCli = path.join(root, 'node_modules', 'prisma', 'build', 'index.js');
const args = process.argv.slice(2);

// Prisma's schema-to-client generation uses its packaged WASM compiler. The
// CLI still probes for its optional native schema engine before dispatching.
// Point that probe at Node itself; `generate` and `validate` do not execute it.
// Migration/deploy commands intentionally keep Prisma's normal engine behavior.
if (['generate', 'validate', 'format'].includes(args[0])) {
  process.env.PRISMA_SCHEMA_ENGINE_BINARY ??= process.execPath;
}

const result = spawnSync(process.execPath, [prismaCli, ...args], {
  cwd: apiRoot,
  env: process.env,
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
