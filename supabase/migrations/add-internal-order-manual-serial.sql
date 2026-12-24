-- Optional manual sequence number per internal order (staff-assigned).
alter table public.internal_orders
  add column if not exists manual_serial text;

create index if not exists internal_orders_manual_serial_idx
  on public.internal_orders (manual_serial text_pattern_ops)
  where manual_serial is not null;