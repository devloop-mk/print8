import { readFileSync } from 'node:fs';
import path from 'node:path';
import { r2PutObject, isR2Configured } from '../src/lib/storage/r2-client.ts';

const R2_KEY = 'email/print8-katalog-current.pdf';
const DEFAULT_SOURCE = 'public/email/print8-katalog-2027.pdf';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  try {
    const text = readFileSync(envPath, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // .env.local optional for dry checks
  }
}

loadEnvLocal();

const sourceArg = process.argv.find((a) => a.startsWith('--source='));
const sourceRel = sourceArg
  ? sourceArg.replace('--source=', '').trim()
  : DEFAULT_SOURCE;
const sourcePath = path.join(process.cwd(), sourceRel.replace(/^\/+/, ''));

if (!isR2Configured()) {
  console.error('R2 is not configured (.env.local)');
  process.exit(1);
}

const pdf = readFileSync(sourcePath);
await r2PutObject(R2_KEY, pdf, 'application/pdf', {
  cacheControl: 'private, max-age=60',
});

console.log(
  JSON.stringify(
    {
      key: R2_KEY,
      bytes: pdf.length,
      source: sourceRel,
      note: 'Re-run after catalog PDF changes; newsletter download links stay the same.',
    },
    null,
    2,
  ),
);