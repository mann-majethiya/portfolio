import fs from 'node:fs';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { buildContentBackup } from '../src/lib/backup';

loadEnv({ path: '.env.local' });

async function main() {
  const backup = await buildContentBackup();
  const stamp = new Date().toISOString().slice(0, 10);
  const outArg = process.argv[2];
  const outPath = path.resolve(outArg ?? `portfolio-backup-${stamp}.json`);

  fs.writeFileSync(outPath, JSON.stringify(backup, null, 2) + '\n', 'utf8');
  console.log(`Exported content backup to ${outPath}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Export failed.');
  process.exit(1);
});
