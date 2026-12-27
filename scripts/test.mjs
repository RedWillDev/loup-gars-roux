import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rm } from 'node:fs/promises';
const outfile = 'tests/werewolf.test.bundle.mjs';
try {
  await build({
    entryPoints: ['tests/werewolf.test.ts'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
  });
  const child = spawnSync(process.execPath, ['--test', outfile], { stdio: 'inherit' });
  process.exitCode = child.status ?? 1;
} finally {
  await rm(outfile, { force: true });
}
