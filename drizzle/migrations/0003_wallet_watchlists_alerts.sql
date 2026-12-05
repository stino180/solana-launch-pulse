CREATE TABLE public.auth_nonces (
  nonce text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.auth_nonces TO service_role;
ALTER TABLE public.auth_nonces ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.watchlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet text NOT NULL,
  launchpad_id text NOT NULL REFERENCES public.launchpads(id) ON DELETE CASCADE,
  alert_above integer,
  alert_below integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wallet, launchpad_id)
);
CREATE INDEX watchlists_launchpad_idx ON public.watchlists (launchpad_id);
GRANT ALL ON public.watchlists TO service_role;
ALTER TABLE public.watchlists ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet text NOT NULL,
  launchpad_id text NOT NULL REFERENCES public.launchpads(id) ON DELETE CASCADE,
  direction text NOT NULL CHECK (direction IN ('above','below')),
  score integer NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX alerts_wallet_created_idx ON public.alerts (wallet, created_at DESC);
CREATE INDEX alerts_launchpad_idx ON public.alerts (launchpad_id);
GRANT ALL ON public.alerts TO service_role;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;