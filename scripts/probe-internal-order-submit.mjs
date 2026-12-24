import fs from 'fs';
import path from 'path';
import pg from 'pg';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    const value = match[2].trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}

function getDatabaseUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;
  const password = process.env.SUPABASE_DB_PASSWORD;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!password || !url) return null;
  const ref = new URL(url).hostname.split('.')[0];
  const region = process.env.SUPABASE_DB_REGION ?? 'eu-central-1';
  return `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-${region}.pooler.supabase.com:5432/postgres`;
}

async function main() {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  console.log('Supabase URL ref:', url ? new URL(url).hostname.split('.')[0] : 'missing');
  console.log('Service role set:', Boolean(service));

  if (service && url) {
    const rpc = await fetch(`${url}/rest/v1/rpc/allocate_internal_order_number`, {
      method: 'POST',
      headers: {
        apikey: service,
        Authorization: `Bearer ${service}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    const rpcText = await rpc.text();
    console.log('RPC allocate_internal_order_number:', rpc.status, rpcText.slice(0, 200));
  }

  const tables = [
    'internal_orders',
    'internal_order_items',
    'internal_order_day_sequences',
    'internal_staff',
    'internal_customers',
  ];

  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    console.log('\nNo SUPABASE_DB_PASSWORD — skip direct SQL table check.');
    return;
  }

  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();
  try {
    for (const t of tables) {
      const r = await client.query(
        `select to_regclass('public.${t}') as reg`,
      );
      console.log(`table ${t}:`, r.rows[0].reg ? 'exists' : 'MISSING');
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});