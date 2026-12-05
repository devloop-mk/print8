/**
 * Production start for Railway.
 *
 * glibc's default allocator keeps a malloc arena per core. sharp (the Next
 * image optimizer and upload processing) allocates a lot of small native
 * buffers, so those arenas stay reserved and the container's RAM bill climbs
 * while CPU stays idle. Capping arenas on Linux does not change Windows dev.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

if (process.platform === 'linux' && !process.env.MALLOC_ARENA_MAX) {
  process.env.MALLOC_ARENA_MAX = '2';
}

const child = spawn(
  process.execPath,
  [nextBin, 'start', ...process.argv.slice(2)],
  { stdio: 'inherit', env: process.env },
);

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
