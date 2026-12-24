-- Additive: primary 4-step order status (does not touch public.orders).
alter table public.internal_orders
  add column if not exists pipeline_status text not null default 'confirmed'
  check (pipeline_status in ('confirmed', 'design_ready', 'printed', 'dispatched'));

create index if not exists internal_orders_pipeline_status_idx
  on public.internal_orders (pipeline_status, submitted_at desc);