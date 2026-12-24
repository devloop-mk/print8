import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { nanoid } from 'nanoid';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    console.error('Missing .env.local');
    process.exit(1);
  }
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    const value = match[2].trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}

function skopjeTodayLabel() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Skopje',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date());
  const d = parts.find((p) => p.type === 'day')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const y = parts.find((p) => p.type === 'year')?.value;
  return `${d}-${m}-${y}`;
}

const SAMPLES = [
  {
    customerName: 'Ана Стојановска',
    customerPhone: '070 111 222',
    instagramUsername: '@ana.stoj',
    orderSource: 'instagram',
    deliveryMethod: 'pickup',
    priority: 'urgent',
    paymentStatus: 'unpaid',
    items: [
      {
        title: 'Маица бело — лого',
        quantity: 2,
        size: 'L',
        color: 'Бела',
        unitPriceMkd: 890,
        designStatus: 'not_started',
        productionStatus: 'waiting',
      },
      {
        title: 'Шолја персонализирана',
        quantity: 1,
        unitPriceMkd: 450,
        designStatus: 'not_started',
        productionStatus: 'waiting',
      },
    ],
    lifecycleStatus: 'confirmed',
    fulfillmentStatus: 'not_ready',
  },
  {
    customerName: 'Марко Петровски',
    customerPhone: '078 333 444',
    orderSource: 'whatsapp',
    deliveryMethod: 'cargo',
    deliveryCostMkd: 190,
    deliveryAddress: { city: 'Скопје', address: 'ул. Македонија 12' },
    priority: 'normal',
    paymentStatus: 'partial',
    items: [
      {
        title: 'Дуксер црн — принт напред',
        quantity: 1,
        size: 'XL',
        color: 'Црна',
        unitPriceMkd: 2200,
        designStatus: 'in_progress',
        productionStatus: 'waiting',
      },
    ],
    lifecycleStatus: 'in_progress',
    fulfillmentStatus: 'not_ready',
  },
  {
    customerName: 'Елена Димитрова',
    customerPhone: '075 555 666',
    orderSource: 'facebook',
    deliveryMethod: 'pickup',
    priority: 'normal',
    paymentStatus: 'paid',
    items: [
      {
        title: 'Капа — везење',
        quantity: 3,
        color: 'Црна',
        unitPriceMkd: 650,
        designStatus: 'approved',
        productionStatus: 'waiting',
      },
      {
        title: 'Торба платна',
        quantity: 5,
        unitPriceMkd: 320,
        designNotRequired: true,
        designStatus: 'not_required',
        productionStatus: 'in_progress',
        productionQtyDone: 2,
      },
    ],
    lifecycleStatus: 'in_progress',
    fulfillmentStatus: 'not_ready',
  },
  {
    customerName: 'Кафе „Арт“ DOOEL',
    customerPhone: '02 777 888',
    orderSource: 'phone',
    deliveryMethod: 'cargo',
    deliveryCostMkd: 190,
    priority: 'urgent',
    paymentStatus: 'unpaid',
    items: [
      {
        title: 'Визитници 500 пар.',
        quantity: 1,
        unitPriceMkd: 2800,
        designStatus: 'approved',
        productionStatus: 'completed',
        productionQtyDone: 1,
      },
      {
        title: 'Маица екипа — 6 бои',
        quantity: 8,
        size: 'M',
        unitPriceMkd: 850,
        designStatus: 'approved',
        productionStatus: 'completed',
        productionQtyDone: 8,
      },
    ],
    lifecycleStatus: 'ready',
    fulfillmentStatus: 'ready_to_pack',
  },
  {
    customerName: 'Никола Илиев (walk-in)',
    customerPhone: '070 999 000',
    orderSource: 'walk_in',
    deliveryMethod: 'pickup',
    priority: 'normal',
    paymentStatus: 'paid',
    items: [
      {
        title: 'Магнети сет 10 пар.',
        quantity: 1,
        unitPriceMkd: 1200,
        designNotRequired: true,
        designStatus: 'not_required',
        productionStatus: 'completed',
        productionQtyDone: 1,
      },
    ],
    lifecycleStatus: 'ready',
    fulfillmentStatus: 'ready_for_pickup',
  },
];

async function main() {
  loadEnv();

  if (process.env.SEED_INTERNAL_ORDERS_CONFIRM !== 'yes') {
    console.error(
      'Adds 5 demo internal orders to the Supabase project in .env.local.\n' +
        '  SEED_INTERNAL_ORDERS_CONFIRM=yes node scripts/seed-internal-orders-sample.mjs',
    );
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const ref = new URL(url).hostname.split('.')[0];
  console.log('Target project ref:', ref);

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: rpcTest, error: rpcErr } = await supabase.rpc(
    'allocate_internal_order_number',
  );
  if (rpcErr) {
    console.error('RPC missing. Run add-internal-orders.sql first:', rpcErr.message);
    process.exit(1);
  }
  // First allocation consumed a number — we will allocate fresh per order below.
  console.log('RPC OK (test number was):', rpcTest);

  const staffId = 'staff-default';
  const created = [];

  for (const sample of SAMPLES) {
    const { data: orderNumber, error: numErr } = await supabase.rpc(
      'allocate_internal_order_number',
    );
    if (numErr) throw new Error(numErr.message);

    const orderId = nanoid();
    const now = new Date().toISOString();
    let subtotal = 0;
    for (const item of sample.items) {
      subtotal += (item.unitPriceMkd ?? 0) * item.quantity;
    }
    const delivery = sample.deliveryCostMkd ?? 0;
    const total = subtotal + delivery;

    const customerId = nanoid();
    const phoneNorm = (sample.customerPhone ?? '').replace(/\D/g, '');
    await supabase.from('internal_customers').insert({
      id: customerId,
      full_name: sample.customerName,
      phone: sample.customerPhone ?? null,
      phone_normalized: phoneNorm.length >= 8 ? phoneNorm : null,
      instagram_username: sample.instagramUsername ?? null,
    });

    const { error: orderError } = await supabase.from('internal_orders').insert({
      id: orderId,
      order_number: orderNumber,
      lifecycle_status: sample.lifecycleStatus,
      priority: sample.priority,
      order_source: sample.orderSource,
      payment_status: sample.paymentStatus,
      delivery_method: sample.deliveryMethod,
      delivery_address: sample.deliveryAddress ?? null,
      delivery_cost_mkd: sample.deliveryCostMkd ?? null,
      subtotal_mkd: subtotal,
      total_mkd: total,
      fulfillment_status: sample.fulfillmentStatus,
      customer_id: customerId,
      customer_name: sample.customerName,
      customer_phone: sample.customerPhone ?? null,
      instagram_username: sample.instagramUsername ?? null,
      created_by_staff_id: staffId,
      submitted_at: now,
      created_at: now,
      updated_at: now,
    });
    if (orderError) throw new Error(orderError.message);

    const itemRows = sample.items.map((item, index) => ({
      id: nanoid(),
      order_id: orderId,
      sort_index: index,
      title: item.title,
      quantity: item.quantity,
      size: item.size ?? null,
      color: item.color ?? null,
      unit_price_mkd: item.unitPriceMkd ?? null,
      line_total_mkd: (item.unitPriceMkd ?? 0) * item.quantity,
      design_not_required: Boolean(item.designNotRequired),
      design_status: item.designStatus,
      production_status: item.productionStatus,
      production_qty_done: item.productionQtyDone ?? 0,
      created_at: now,
      updated_at: now,
    }));

    const { error: itemsError } = await supabase.from('internal_order_items').insert(itemRows);
    if (itemsError) throw new Error(itemsError.message);

    await supabase.from('internal_order_activity').insert({
      id: nanoid(),
      order_id: orderId,
      staff_id: staffId,
      action: 'order_submitted',
      detail: { orderNumber, seeded: true },
    });

    created.push({ orderNumber, orderId, customer: sample.customerName });
  }

  console.log(`\nCreated ${created.length} sample orders (${skopjeTodayLabel()} numbering):`);
  for (const row of created) {
    console.log(`  ${row.orderNumber} — ${row.customer}`);
  }
  console.log('\nOpen http://localhost:3000/admin/internal-orders');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});