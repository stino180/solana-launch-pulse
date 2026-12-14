<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All CoinGecko calls go through `src/lib/coingecko.server.ts` (`cgFetch`, the "cg-proxy"); the key is read from the `COINGECKO_API_KEY` secret and never reaches the browser. Why: the stack uses server functions, not Supabase Edge Functions.
- `cgFetch` tries the Pro API host/header first (hackathon keys are Analyst) and switches once to the Demo host if the key is rejected; `COINGECKO_PLAN=demo` starts on Demo. Why: CoinGecko Demo and Pro keys use different hosts.
- The 15-minute snapshot is the `/api/public/snapshot` route, scheduled as the managed HTTP job `launchpad-snapshot` and guarded by `authenticateCronRequest`. Why: cron callers must be verified.
- Scoring rules live in `src/lib/score.ts` (pure, tested in `src/test/score.test.ts`). Why: one source for battery bands and sub-scores.
- Pages fall back to deterministic sample data (`src/lib/mock.ts`) when no snapshots or CoinGecko data exist, and show a sample-data notice. Why: the UI must work before the first snapshot.
- Every chart and table renders `<Attribution />` ("Data by CoinGecko API"). Why: CoinGecko attribution requirement.
- Protocol revenue is the only non-CoinGecko data: fetched from DefiLlama's free API in `src/lib/defillama.server.ts`, slugs in `launchpads.defillama_slug` mirrored as `llamaSlug` in `src/lib/launchpads.ts`. Why: CoinGecko has no launchpad revenue.
- `vite.config.ts` maps `buffer` to the npm package in the client bundle only. Why: @solana/web3.js (wallet sign-in) needs Buffer in the browser; without it the page crashes on load.
- The graduation rate (share of launches that graduate off the bonding curve, from the new-pools sample; `graduationRate` in `src/lib/snapshot.server.ts`) is stored in the legacy `pct_1m_fdv` / `score_1m_fdv` columns. Launchpads without `gradDexIds` score it neutral and show a dash. Why: bonding-curve pools can't reach $1M FDV, so that metric always read 0, and renaming columns would need a migration.
- Night edition: `.dark` tokens in `src/styles.css`, chosen before paint by `THEME_SCRIPT` in `src/components/pulse/ThemeToggle.tsx` (system default, remembered in localStorage). Why: no flash of the wrong theme.
- Visual world is a market page in a financial paper (tokens in `src/styles.css`): newsprint background, black ink, hairline rules, Source Serif 4 for headings, Public Sans for text, IBM Plex Mono for figures, and the five health bands in muted print inks. Small corners, no pills, eyebrow labels, glows or gradients; the battery is drawn with a hairline outline and square segments. Why: it is a market-data page for traders, and it should read like one rather than a generic dark crypto dashboard.
- "Made it big" counts graduates of the last 7 days now worth $1M / $10M / $50M+ (`graduateWinners` + `valueLadder` in `src/lib/snapshot.server.ts`), from CoinGecko's `/onchain/pools/megafilter` on each launchpad's graduation DEX, matched by mint ending, one count per token at its best pool; stored in `snapshots.winners_1m/10m/50m` (null = not measured: Meteora DBC, Moonshot), refreshed only in the :00 slot and carried forward otherwise, at most `WINNER_PAGES` pages per DEX (`winners_capped` = the $1M count is a lower bound, shown with a +). Graduates under a day old also feed Top launches. The megafilter needs an Analyst-or-higher key; on a Demo key the counts stay null. Why: bonding-curve pools never reach $1M, so winners have to be found where they graduate; and a Workers run may make at most 50 outgoing requests, which the snapshot was already close to.

