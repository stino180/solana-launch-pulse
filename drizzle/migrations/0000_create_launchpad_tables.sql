CREATE TABLE public.launchpads (
  id text PRIMARY KEY,
  name text NOT NULL,
  dex_id text NOT NULL,
  token_cg_id text,
  token_symbol text,
  sort_order int NOT NULL DEFAULT 0
);
GRANT SELECT ON public.launchpads TO anon, authenticated;
GRANT ALL ON public.launchpads TO service_role;
ALTER TABLE public.launchpads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read launchpads" ON public.launchpads FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.launchpads (id, name, dex_id, token_cg_id, token_symbol, sort_order) VALUES
 ('pumpfun','Pump.fun','pump-fun','pump-fun','PUMP',1),
 ('letsbonk','LetsBonk','raydium-launchlab','bonk','BONK',2),
 ('meteora-dbc','Meteora DBC','meteora-dbc','meteora','MET',3),
 ('moonshot','Moonshot','moonshot',NULL,NULL,4);

CREATE TABLE public.snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  launchpad_id text NOT NULL REFERENCES public.launchpads(id) ON DELETE CASCADE,
  captured_at timestamptz NOT NULL DEFAULT now(),
  new_pools_24h int NOT NULL DEFAULT 0,
  volume_24h_usd numeric NOT NULL DEFAULT 0,
  pct_1m_fdv numeric NOT NULL DEFAULT 0,
  token_change_7d numeric,
  token_price_usd numeric,
  score_new_pools int NOT NULL DEFAULT 0,
  score_volume int NOT NULL DEFAULT 0,
  score_1m_fdv int NOT NULL DEFAULT 0,
  score_token int NOT NULL DEFAULT 0,
  score int NOT NULL DEFAULT 0
);
CREATE INDEX snapshots_lp_time_idx ON public.snapshots (launchpad_id, captured_at DESC);
GRANT SELECT ON public.snapshots TO anon, authenticated;
GRANT ALL ON public.snapshots TO service_role;
ALTER TABLE public.snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read snapshots" ON public.snapshots FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.top_launches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  launchpad_id text NOT NULL REFERENCES public.launchpads(id) ON DELETE CASCADE,
  pool_address text NOT NULL UNIQUE,
  token_name text NOT NULL,
  token_symbol text,
  created_at_pool timestamptz NOT NULL,
  fdv_usd numeric NOT NULL,
  minutes_to_1m numeric NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX top_launches_minutes_idx ON public.top_launches (minutes_to_1m);
GRANT SELECT ON public.top_launches TO anon, authenticated;
GRANT ALL ON public.top_launches TO service_role;
ALTER TABLE public.top_launches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read top launches" ON public.top_launches FOR SELECT TO anon, authenticated USING (true);