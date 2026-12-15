# Launchpad Pulse

**A live battery meter for Solana's memecoin launchpads: is the casino packed or empty right now?**

Live: https://stino180-solana-launch-pulse.we93ff.workers.dev
Track: Analytics · Long Tail hackathon (CoinGecko API × Superteam)

![Overview](docs/screenshots/overview.jpg)

| Night edition: trend arrows and the 7-day market battery | Launchpad table and Made it big |
| --- | --- |
| ![Night edition](docs/screenshots/night-week.jpg) | ![Launchpads and Made it big](docs/screenshots/launchpads-made-it-big.jpg) |

## What it shows

Each launchpad (Pump.fun, LetsBonk, Meteora DBC, Moonshot) gets a 0–100 battery, refreshed every 15 minutes:

| Band | Score |
| --- | --- |
| Dead | 0–19 |
| Cooling | 20–39 |
| Steady | 40–59 |
| Busy | 60–79 |
| Mania | 80–100 |

The battery blends five signals:

- **New launches, 24h** (30%): estimated from CoinGecko's newest-pools feed (each launchpad's share of the sample times the sample's launch rate).
- **Trading volume, 24h** (30%): summed across the launchpad's top pools.
- **Graduation rate** (20%): the share of launches that leave the bonding curve for a full trading pool, counted in the same sample. It's measured where graduates can be told apart (Pump.fun to PumpSwap, LetsBonk to Raydium, by mint ending); Meteora DBC and Moonshot score neutral.
- **Launchpad token, 7d** (10%): PUMP, BONK and MET price change.
- **Protocol revenue, 24h** (10%): from DefiLlama.

Each signal starts on fixed ranges and shifts toward the launchpad's own last 7 days as history builds up, so a quiet day for Pump.fun reads differently from a busy day for Moonshot.

**Pages:**

- **Overview:** market battery (volume-weighted), the verdict, 1h and 24h arrows, a 7-day market chart, the launchpad table, **Made it big** (graduates of the last 7 days now worth $1M / $10M / $50M+, from the pool megafilter), and a share-image button.
- **Launchpad detail:** each signal over time with its sub-score, plus the token price chart.
- **Compare:** launchpads side by side over 24h, 7d or 30d.
- **Top launches:** graduates under a day old already worth $1M+.

There's also a night edition (theme toggle), and wallet sign-in lets you star launchpads and get alerts when a battery crosses a level you pick.

## How CoinGecko API is used

All calls run on the server (`src/lib/coingecko.server.ts`); the key never reaches the browser. A snapshot job stores one row per launchpad every 15 minutes in Supabase, and the pages read those rows, so a visit costs no API calls.

| Endpoint | Used for |
| --- | --- |
| `/onchain/networks/solana/new_pools` (10 pages) | Launch rate per launchpad and graduation rate |
| `/onchain/networks/solana/dexes/{dex}/pools?sort=h24_volume_usd_desc` | 24h volume per launchpad, and young pools for Top launches |
| `/coins/markets?ids=pump-fun,bonk,meteora&price_change_percentage=7d` | Launchpad token price and 7-day change |
| `/coins/{id}/market_chart` | Token price chart on the detail page |
| `/onchain/pools/megafilter` (Analyst plan) | Made it big: graduates of the last 7 days worth $1M / $10M / $50M+ on PumpSwap and Raydium, with $20k+ liquidity |

## How Solana is used

- The whole product measures Solana: its four biggest memecoin launchpads, their DEXes (Pump.fun, PumpSwap, Raydium LaunchLab, Raydium, Meteora DBC, Moonshot) and their tokens.
- **Sign in with a Solana wallet.** Phantom or Solflare signs a one-time message (no transaction, no fees). The server checks the ed25519 signature against the wallet's public key (`src/lib/wallet-auth.ts`) and opens a session. Your watchlist and alerts are tied to that wallet.

## Run it locally

Requirements: [Bun](https://bun.sh) (or Node 20+), a [Supabase](https://supabase.com) project, and a CoinGecko API key.

```bash
bun install
cp .env.example .env          # fill in the values
# In the Supabase SQL editor, run supabase/schema.sql once
bun run dev
# Take a first snapshot (repeat every 15 min, or wait for the cron):
curl -X POST http://localhost:5173/api/public/snapshot -H "Authorization: Bearer $EXTERNAL_CRON_SECRET"
bun run test
```

Until the first snapshot lands, the site shows clearly labeled sample data.

### Environment

See `.env.example`. The committed `.env` holds only the Supabase URL and **publishable** key, which are meant to be public (browsers use them; tables are protected by row-level security). Every secret (`COINGECKO_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `EXTERNAL_CRON_SECRET`, `SESSION_SECRET`) is a Cloudflare Worker secret and never committed.

## Deploy

Cloudflare Workers, built from this repo on every push: build command `bun run build`, deploy command `npx wrangler deploy`. Add the secrets above as **Secret** variables (plain-text variables are wiped on each deploy). Schedule `POST /api/public/snapshot` every 15 minutes with `Authorization: Bearer <EXTERNAL_CRON_SECRET>`. Both cron-job.org and the included GitHub Actions workflow (`.github/workflows/snapshot.yml`) work.

## Stack

TanStack Start (React, server functions), Vite, TypeScript, Tailwind, Supabase (Postgres), tweetnacl for signature checks, Cloudflare Workers. Charts are hand-drawn SVG.

Data by [CoinGecko API](https://www.coingecko.com/en/api). Revenue by [DefiLlama](https://defillama.com).
