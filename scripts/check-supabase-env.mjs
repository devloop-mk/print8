import fs from 'fs';
import path from 'path';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    console.error('No .env.local found');
    process.exit(1);
  }
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

function refFromUrl(url) {
  try {
    return new URL(url).hostname.split('.')[0];
  } catch {
    return null;
  }
}

function refFromJwt(jwt) {
  try {
    const part = jwt.split('.')[1];
    if (!part) return null;
    const json = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return json.ref ?? json.project_ref ?? null;
  } catch {
    return null;
  }
}

async function probe(label, url, key) {
  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });
  const body = await res.text();
  return { label, status: res.status, body: body.slice(0, 120) };
}

async function main() {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  const urlRef = refFromUrl(url ?? '');
  console.log('Project ref from URL:', urlRef ?? '(invalid URL)');

  for (const [name, key] of [
    ['anon', anon],
    ['service_role', service],
  ]) {
    if (!key) {
      console.log(`${name}: MISSING`);
      continue;
    }
    const keyRef = refFromJwt(key);
    const match = urlRef && keyRef ? (urlRef === keyRef ? 'OK' : `MISMATCH (key is for ${keyRef})`) : '?';
    console.log(`${name}: length=${key.length}, jwt ref=${keyRef ?? '?'}, vs URL: ${match}`);
  }

  if (!url || !anon || !service) {
    console.log('\nFix missing vars, save .env.local, restart npm run dev.');
    process.exit(1);
  }

  console.log('\nHTTP probe:');
  for (const [label, key] of [
    ['anon', anon],
    ['service_role', service],
  ]) {
    const r = await probe(label, url, key);
    console.log(`  ${r.label}: HTTP ${r.status} — ${r.body}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});