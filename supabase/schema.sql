-- Launchpad Pulse: full database schema for a fresh Supabase project.
-- Rebuilt from src/integrations/supabase/types.ts and the server code when moving off Lovable Cloud.
-- Paste into the Supabase SQL editor and run once. Safe to re-run.
--
-- Every table has row level security on and no policies: the browser never talks to the database.
-- All reads and writes go through server code using the service role key, which bypasses RLS.

create extension if not exists pgcrypto;

create table if not exists public.launchpads (
  id text primary key,
  name text not null,
  dex_id text not null,
  token_cg_id text,
  token_symbol text,
  defillama_slug text,
  sort_order integer not null default 0
);

-- Mirrors LAUNCHPADS in src/lib/launchpads.ts.
insert into public.launchpads (id, name, dex_id, token_cg_id, token_symbol, defillama_slug, sort_order) values
  ('pumpfun', 'Pump.fun', 'pump-fun', 'pump-fun', 'PUMP', 'pump.fun', 1),
  ('letsbonk', 'LetsBonk', 'raydium-launchlab', 'bonk', 'BONK', 'letsbonk.fun', 2),
  ('meteora-dbc', 'Meteora DBC', 'meteora-dbc', 'meteora', 'MET', 'meteora-dynamic-bonding-curve', 3),
  ('moonshot', 'Moonshot', 'moonshot', null, null, 'moonshot-create', 4)
on conflict (id) do update set
  name = excluded.name, dex_id = excluded.dex_id, token_cg_id = excluded.token_cg_id,
  token_symbol = excluded.token_symbol, defillama_slug = excluded.defillama_slug, sort_order = excluded.sort_order;

-- One row per launchpad per 15-minute slot; the unique key makes repeated triggers harmless.
create table if not exists public.snapshots (
  id uuid primary key default gen_random_uuid(),
  launchpad_id text not null references public.launchpads (id) on delete cascade,
  captured_at timestamptz not null,
  new_pools_24h integer not null default 0,
  volume_24h_usd numeric not null default 0,
  pct_1m_fdv numeric not null default 0,
  token_price_usd numeric,
  token_change_7d numeric,
  revenue_24h_usd numeric,
  revenue_30d_usd numeric,
  score_new_pools numeric not null default 0,
  score_volume numeric not null default 0,
  score_1m_fdv numeric not null default 0,
  score_token numeric not null default 0,
  score_revenue numeric not null default 0,
  score numeric not null default 0,
  unique (launchpad_id, captured_at)
);
-- Graduates of the last 7 days now worth $1M / $10M / $50M+ (null where not measured).
alter table public.snapshots add column if not exists winners_1m integer;
alter table public.snapshots add column if not exists winners_10m integer;
alter table public.snapshots add column if not exists winners_50m integer;
-- True when the search hit its page cap, so the counts are "at least".
alter table public.snapshots add column if not exists winners_capped boolean;
create index if not exists snapshots_launchpad_captured on public.snapshots (launchpad_id, captured_at desc);
create index if not exists snapshots_captured on public.snapshots (captured_at desc);

create table if not exists public.top_launches (
  id uuid primary key default gen_random_uuid(),
  pool_address text not null unique,
  launchpad_id text not null references public.launchpads (id) on delete cascade,
  token_name text not null,
  token_symbol text,
  fdv_usd numeric not null default 0,
  minutes_to_1m numeric not null default 0,
  created_at_pool timestamptz not null,
  updated_at timestamptz not null default now()
);
create index if not exists top_launches_created on public.top_launches (created_at_pool desc);

-- One-time sign-in nonces for wallet sign-in (expire after 5 minutes, usable once).
create table if not exists public.auth_nonces (
  nonce text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  wallet text not null,
  launchpad_id text not null references public.launchpads (id) on delete cascade,
  alert_above numeric,
  alert_below numeric,
  created_at timestamptz not null default now(),
  unique (wallet, launchpad_id)
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  wallet text not null,
  launchpad_id text not null references public.launchpads (id) on delete cascade,
  direction text not null,
  score numeric not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists alerts_wallet_created on public.alerts (wallet, created_at desc);

alter table public.launchpads enable row level security;
alter table public.snapshots enable row level security;
alter table public.top_launches enable row level security;
alter table public.auth_nonces enable row level security;
alter table public.watchlists enable row level security;
alter table public.alerts enable row level security;

-- Newer Supabase projects don't grant API roles access to tables made in the SQL editor.
-- The server uses the service role, so grant it everything in public (now and for future tables).
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on functions to service_role;

-- The dashboard pages read these public numbers with the publishable key (src/lib/db.server.ts).
-- Read-only for everyone; wallets, watchlists, alerts and nonces stay server-only.
grant usage on schema public to anon, authenticated;
grant select on public.launchpads, public.snapshots, public.top_launches to anon, authenticated;
drop policy if exists "Public read" on public.launchpads;
create policy "Public read" on public.launchpads for select to anon, authenticated using (true);
drop policy if exists "Public read" on public.snapshots;
create policy "Public read" on public.snapshots for select to anon, authenticated using (true);
drop policy if exists "Public read" on public.top_launches;
create policy "Public read" on public.top_launches for select to anon, authenticated using (true);
