-- Black Friday public code BF8: 8% off merchandise (not delivery). Toggle via admin.

insert into public.coupons (
  id,
  code,
  kind,
  discount_amount,
  min_order_amount,
  starts_at,
  ends_at,
  max_redemptions_per_day,
  max_redemptions_total,
  active,
  issued_to_email,
  issued_from_order_id,
  note,
  created_at
)
values (
  'promo-black-friday-bf8',
  'BF8',
  'public',
  999999,
  0,
  null,
  null,
  null,
  null,
  false,
  null,
  null,
  'store_percent|8',
  now()
)
on conflict (id) do update set
  code = excluded.code,
  note = excluded.note,
  discount_amount = excluded.discount_amount,
  min_order_amount = excluded.min_order_amount;