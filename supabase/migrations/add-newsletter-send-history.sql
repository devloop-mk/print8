-- Newsletter broadcast history (per-recipient delivery log for admin).

create table if not exists public.newsletter_broadcasts (
  id text primary key,
  dedupe_key text not null,
  template_id text,
  subject_mk text not null,
  subject_en text,
  is_test boolean not null default false,
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  skipped_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists newsletter_broadcasts_created_at_idx
  on public.newsletter_broadcasts (created_at desc);

create index if not exists newsletter_broadcasts_dedupe_key_idx
  on public.newsletter_broadcasts (dedupe_key);

create table if not exists public.newsletter_broadcast_deliveries (
  id text primary key,
  broadcast_id text not null references public.newsletter_broadcasts (id) on delete cascade,
  dedupe_key text not null,
  subscriber_id text not null,
  email text not null,
  status text not null check (status in ('sent', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists newsletter_broadcast_deliveries_broadcast_idx
  on public.newsletter_broadcast_deliveries (broadcast_id);

create index if not exists newsletter_broadcast_deliveries_subscriber_idx
  on public.newsletter_broadcast_deliveries (subscriber_id);

create index if not exists newsletter_broadcast_deliveries_dedupe_key_idx
  on public.newsletter_broadcast_deliveries (dedupe_key);

-- One successful send per subscriber per campaign (template or custom content hash).
create unique index if not exists newsletter_broadcast_deliveries_dedupe_sent_unique
  on public.newsletter_broadcast_deliveries (subscriber_id, dedupe_key)
  where (status = 'sent');

grant all on table public.newsletter_broadcasts to postgres, service_role;
grant all on table public.newsletter_broadcast_deliveries to postgres, service_role;