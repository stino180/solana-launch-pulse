# Solana Launch Pulse

Build "Launchpad Pulse", a dashboard showing how busy the Solana memecoin launchpad market is.

Stack: React + Vite + TypeScript + Tailwind + shadcn, Supabase for backend. Dark theme, clean data-dashboard look, works on mobile.

The centerpiece is a battery / health meter (0-100) with labels: 0-19 Dead, 20-39 Cooling, 40-59 Steady, 60-79 Busy, 80-100 Mania.

Pages:

1. Overview: a large market-wide battery, then a card per launchpad (Pump.fun, LetsBonk, Meteora DBC, Moonshot) with its battery, 24h new pools, 24h volume, % of new tokens reaching $1M FDV, and launchpad token 7d price change. A one-line verdict at the top.

2. Launchpad detail (/lp/:id): each metric with a 7-day sparkline and its 0-100 sub-score, plus the launchpad token price chart.

3. Compare: pick 2+ launchpads and a period (24h, 7d, 30d), show their metrics side by side on shared charts.

4. Top launches today: table of tokens that hit $1M FDV fastest.

Data: all CoinGecko calls go through a Supabase Edge Function named cg-proxy that reads COINGECKO_API_KEY from Supabase secrets. Never put the key in frontend code. Use CoinGecko onchain endpoints for Solana (new_pools, dexes/{dex}/pools) and /coins/{id}/market_chart for launchpad tokens. Add "Data by CoinGecko" attribution with a link under every chart and table.

Create a scheduled Edge Function "snapshot" that runs every 15 minutes, computes each launchpad's metrics and writes a row to the snapshots table. Create the tables below. Use mock data in the UI until snapshots exist.

[paste the Tables list from the plan here]

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/81092bd7-d4c1-4f10-a41a-74853de5cb1f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
