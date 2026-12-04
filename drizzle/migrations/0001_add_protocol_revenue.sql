ALTER TABLE public.launchpads ADD COLUMN IF NOT EXISTS defillama_slug text;
UPDATE public.launchpads SET defillama_slug = CASE id
  WHEN 'pumpfun' THEN 'pump.fun'
  WHEN 'letsbonk' THEN 'letsbonk.fun'
  WHEN 'meteora-dbc' THEN 'meteora-dynamic-bonding-curve'
  WHEN 'moonshot' THEN 'moonshot-create' END;
ALTER TABLE public.snapshots ADD COLUMN IF NOT EXISTS revenue_24h_usd numeric;
ALTER TABLE public.snapshots ADD COLUMN IF NOT EXISTS revenue_30d_usd numeric;
ALTER TABLE public.snapshots ADD COLUMN IF NOT EXISTS score_revenue numeric NOT NULL DEFAULT 50;