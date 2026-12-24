-- Print8 internal order management (offline / social / phone orders).
-- ADDITIVE ONLY: does not alter public.orders, checkout tables, or existing rows.
-- Apply only on local or dedicated dev Supabase (see scripts/apply-internal-orders-migration.mjs).

create table if not exists public.internal_order_day_sequences (
  business_date date primary key,
  last_number integer not null check (last_number >= 1)
);

create table if not exists public.internal_staff (
  id text primary key,
  display_name text not null,
  roles jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.internal_customers (
  id text primary key,
  full_name text not null,
  phone text,
  phone_normalized text,
  instagram_username text,
  default_delivery jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists internal_customers_phone_norm_uidx
  on public.internal_customers (phone_normalized)
  where phone_normalized is not null and phone_normalized <> '';

create index if not exists internal_customers_name_idx
  on public.internal_customers (lower(full_name));

create table if not exists public.internal_order_drafts (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  created_by_staff_id text references public.internal_staff (id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists internal_order_drafts_updated_idx
  on public.internal_order_drafts (updated_at desc);

create table if not exists public.internal_orders (
  id text primary key,
  order_number text not null,
  lifecycle_status text not null default 'confirmed'
    check (lifecycle_status in ('confirmed', 'in_progress', 'ready', 'completed', 'cancelled')),
  pipeline_status text not null default 'confirmed'
    check (pipeline_status in ('confirmed', 'design_ready', 'printed', 'dispatched')),
  priority text not null default 'normal' check (priority in ('normal', 'urgent')),
  deadline_at timestamptz,
  order_source text
    check (order_source is null or order_source in (
      'instagram', 'facebook', 'phone', 'whatsapp', 'walk_in', 'other'
    )),
  payment_method text
    check (payment_method is null or payment_method in ('cash', 'card', 'bank', 'other')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'partial', 'paid', 'refunded')),
  delivery_method text not null default 'pickup'
    check (delivery_method in ('pickup', 'cargo')),
  delivery_address jsonb,
  delivery_cost_mkd numeric check (delivery_cost_mkd is null or delivery_cost_mkd >= 0),
  discount_mkd numeric check (discount_mkd is null or discount_mkd >= 0),
  subtotal_mkd numeric check (subtotal_mkd is null or subtotal_mkd >= 0),
  total_mkd numeric check (total_mkd is null or total_mkd >= 0),
  fulfillment_status text not null default 'not_ready'
    check (fulfillment_status in (
      'not_ready', 'ready_to_pack', 'packing', 'packed',
      'ready_for_pickup', 'shipped', 'fulfillment_completed'
    )),
  customer_id text references public.internal_customers (id),
  customer_name text not null,
  customer_phone text,
  instagram_username text,
  internal_notes text,
  cargo_company text,
  tracking_number text,
  shipped_at timestamptz,
  picked_up_at timestamptz,
  created_by_staff_id text references public.internal_staff (id),
  submitted_at timestamptz not null default now(),
  cancelled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internal_orders_order_number_unique unique (order_number)
);

create index if not exists internal_orders_submitted_idx
  on public.internal_orders (submitted_at desc);

create index if not exists internal_orders_number_search_idx
  on public.internal_orders (order_number text_pattern_ops);

create index if not exists internal_orders_lifecycle_idx
  on public.internal_orders (lifecycle_status, submitted_at desc);

create index if not exists internal_orders_deadline_idx
  on public.internal_orders (deadline_at nulls last);

create index if not exists internal_orders_customer_idx
  on public.internal_orders (customer_id);

create table if not exists public.internal_order_items (
  id text primary key,
  order_id text not null references public.internal_orders (id) on delete cascade,
  sort_index integer not null default 0,
  catalog_product_id text,
  title text not null,
  quantity integer not null check (quantity > 0),
  size text,
  color text,
  print_position text,
  print_dimensions text,
  unit_price_mkd numeric check (unit_price_mkd is null or unit_price_mkd >= 0),
  line_total_mkd numeric check (line_total_mkd is null or line_total_mkd >= 0),
  design_instructions text,
  design_not_required boolean not null default false,
  design_status text not null default 'not_started'
    check (design_status in (
      'not_started', 'in_progress', 'waiting_info',
      'waiting_approval', 'approved', 'not_required'
    )),
  production_status text not null default 'waiting'
    check (production_status in (
      'waiting', 'in_progress', 'partial', 'completed', 'problem'
    )),
  production_qty_done integer not null default 0 check (production_qty_done >= 0),
  production_notes text,
  assigned_designer_staff_id text references public.internal_staff (id),
  item_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists internal_order_items_order_idx
  on public.internal_order_items (order_id, sort_index);

create index if not exists internal_order_items_design_idx
  on public.internal_order_items (design_status, order_id);

create index if not exists internal_order_items_production_idx
  on public.internal_order_items (production_status, order_id);

create table if not exists public.internal_order_attachments (
  id text primary key,
  order_id text not null references public.internal_orders (id) on delete cascade,
  item_id text references public.internal_order_items (id) on delete set null,
  kind text not null check (kind in (
    'customer_reference', 'design_source', 'finished_artwork', 'other'
  )),
  uploaded_file_id text references public.uploaded_files (id),
  label text,
  created_by_staff_id text references public.internal_staff (id),
  created_at timestamptz not null default now()
);

create index if not exists internal_order_attachments_order_idx
  on public.internal_order_attachments (order_id);

create table if not exists public.internal_order_activity (
  id text primary key,
  order_id text not null references public.internal_orders (id) on delete cascade,
  item_id text references public.internal_order_items (id) on delete set null,
  staff_id text references public.internal_staff (id),
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists internal_order_activity_order_idx
  on public.internal_order_activity (order_id, created_at desc);

create table if not exists public.internal_packing_checks (
  id text primary key,
  order_id text not null references public.internal_orders (id) on delete cascade,
  item_id text references public.internal_order_items (id) on delete cascade,
  check_key text not null,
  checked boolean not null default false,
  checked_by_staff_id text references public.internal_staff (id),
  checked_at timestamptz,
  unique (order_id, check_key, item_id)
);

create index if not exists internal_packing_checks_order_idx
  on public.internal_packing_checks (order_id);

create or replace function public.allocate_internal_order_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  skopje_date date;
  seq integer;
  date_label text;
  seq_label text;
begin
  skopje_date := (timezone('Europe/Skopje', now()))::date;

  insert into internal_order_day_sequences as s (business_date, last_number)
  values (skopje_date, 1)
  on conflict (business_date)
  do update set last_number = s.last_number + 1
  returning last_number into seq;

  date_label := to_char(skopje_date, 'DD-MM-YYYY');
  if seq < 1000 then
    seq_label := lpad(seq::text, 3, '0');
  else
    seq_label := seq::text;
  end if;

  return date_label || '-' || seq_label;
end;
$$;

revoke all on function public.allocate_internal_order_number() from public;
grant execute on function public.allocate_internal_order_number() to service_role;

insert into public.internal_staff (id, display_name, roles, active)
values (
  'staff-default',
  'Екипа Print 8',
  '["administrator","order_manager","designer","production","packing"]'::jsonb,
  true
)
on conflict (id) do nothing;