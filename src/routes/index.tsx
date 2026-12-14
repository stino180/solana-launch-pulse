import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { pulseQuery } from "@/lib/queries";
import { marketScore } from "@/lib/score";
import { verdict } from "@/lib/verdict";
import { int, pct, usd } from "@/lib/format";
import { Battery, BandLegend, CalibrationBadge } from "@/components/pulse/Battery";
import { Attribution, MockNotice } from "@/components/pulse/Attribution";
import { StarButton, useWatchlist } from "@/components/pulse/StarButton";
import { TrendArrows } from "@/components/pulse/Trend";
import { MarketChart } from "@/components/pulse/MarketChart";
import { ShareImage } from "@/components/pulse/ShareImage";
import { marketSeries, scoreChange } from "@/lib/trend";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Launchpad Pulse — Solana memecoin launchpad health" },
      { name: "description", content: "A live health meter for Pump.fun, LetsBonk, Meteora DBC and Moonshot." },
      { property: "og:title", content: "Launchpad Pulse" },
      { property: "og:description", content: "A live health meter for Solana memecoin launchpads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(pulseQuery("7d")),
  component: Overview,
  errorComponent: () => <p className="text-muted-foreground">Couldn't load the market data. Try refreshing.</p>,
  notFoundComponent: () => <p>Not found</p>,
});

function Overview() {
  const { data } = useSuspenseQuery(pulseQuery("7d"));
  const latest = data.launchpads.map((lp) => ({ lp, p: lp.points[lp.points.length - 1] }));
  const market = marketScore(latest.map(({ p }) => ({ score: p?.score ?? 0, volume: p?.volume24hUsd ?? 0 })));
  const { items: watch } = useWatchlist();
  const starred = new Set(watch.map((w) => w.launchpadId));
  const ordered = [...latest].sort((a, b) => Number(starred.has(b.lp.id)) - Number(starred.has(a.lp.id)));
  const leader = [...latest].sort((a, b) => (b.p?.score ?? 0) - (a.p?.score ?? 0))[0];
  const calibrating = Math.min(...data.launchpads.map((lp) => lp.historyDays));
  const updated = new Date(data.updatedAt).toISOString().slice(11, 16);
  const history = marketSeries(data.launchpads);
  const marketTrend = { h1: scoreChange(history, 1), h24: scoreChange(history, 24) };
  const headline = verdict(market, leader ? { name: leader.lp.name, score: leader.p?.score ?? 0 } : undefined);

  return (
    <div className="space-y-8">
      <MockNotice show={data.isMock} />

      <header className="border-b border-foreground pb-6">
        <p className="text-sm text-muted-foreground">
          Solana launchpad market · updated <span className="font-mono">{updated}</span> UTC
        </p>
        <h1 className="mt-2 max-w-3xl text-3xl leading-tight sm:text-5xl">{headline}</h1>
        <details className="group mt-4 max-w-3xl text-sm">
          <summary className="cursor-pointer list-none text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-foreground [&::-webkit-details-marker]:hidden">
            What is this?
          </summary>
          <div className="mt-3 space-y-2 border-l-2 border-foreground pl-4 leading-relaxed">
            <p>
              Launchpad Pulse is a health meter for the four Solana memecoin launchpads: Pump.fun, LetsBonk, Meteora
              DBC and Moonshot. Each gets a battery from 0 to 100, refreshed every 15 minutes from CoinGecko's
              onchain data.
            </p>
            <p>
              The battery mixes how many new tokens launched in the last day, how much they traded, what share of
              them graduated off the bonding curve to a full trading pool, the launchpad's own token price, and its revenue. Each is scored against
              fixed ranges at first, then more and more against the launchpad's own last week.
            </p>
            <p>
              The market battery weights every launchpad by its trading volume. Read it as weather: Dead and Cooling
              mean few launches and thin trading; Busy and Mania mean the casino is packed. Sign in with a wallet to
              star launchpads and get alerts when one crosses a level you pick.
            </p>
          </div>
        </details>
      </header>

      <section aria-labelledby="market-heading" className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
        <div>
          <h2 id="market-heading" className="text-xl">Market battery</h2>
          <p className="mt-1 text-sm text-muted-foreground">All launchpads, weighted by 24h volume.</p>
          <TrendArrows h1={marketTrend.h1} h24={marketTrend.h24} className="mt-2" />
        </div>
        <div>
          <Battery score={market} size="lg" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <BandLegend />
            <ShareImage
              market={market}
              headline={headline}
              rows={latest.map(({ lp, p }) => ({ name: lp.name, score: p?.score ?? 0 }))}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="week-heading" className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div>
          <h2 id="week-heading" className="text-xl">Last 7 days</h2>
          <p className="mt-1 text-sm text-muted-foreground">The market battery, hour by hour.</p>
        </div>
        <div className="pr-6">
          <MarketChart points={history} />
        </div>
      </section>

      <section aria-labelledby="launchpads-heading">
        <h2 id="launchpads-heading" className="border-b border-foreground pb-2 text-xl">
          Launchpads
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">Launchpad</th>
                <th scope="col" className="w-56 py-2 pr-3 font-medium">Health</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">New pools 24h</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Volume 24h</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Graduate</th>
                <th scope="col" className="py-2 text-right font-medium">Token 7d</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map(({ lp, p }) => {
                const change = p?.tokenChange7d ?? null;
                return (
                  <tr key={lp.id} className="border-b border-border transition-colors hover:bg-card">
                    <th scope="row" className="py-3 pr-3 text-left font-normal">
                      <div className="flex items-center gap-1">
                        <StarButton launchpadId={lp.id} name={lp.name} />
                        <Link
                          to="/lp/$id"
                          params={{ id: lp.id }}
                          className="font-serif text-base font-semibold hover:underline"
                        >
                          {lp.name}
                        </Link>
                      </div>
                    </th>
                    <td className="py-3 pr-3">
                      <Battery score={p?.score ?? 0} size="sm" />
                      <TrendArrows h1={scoreChange(lp.points, 1)} h24={scoreChange(lp.points, 24)} className="mt-1" />
                    </td>
                    <td className="py-3 pr-3 text-right font-mono">{int(p?.newPools24h ?? 0)}</td>
                    <td className="py-3 pr-3 text-right font-mono">{usd(p?.volume24hUsd ?? 0)}</td>
                    <td className="py-3 pr-3 text-right font-mono">{lp.gradDexIds.length ? pct(p?.gradRate ?? 0) : "—"}</td>
                    <td
                      className={`py-3 text-right font-mono ${change == null ? "text-muted-foreground" : change >= 0 ? "text-band-busy" : "text-band-dead"}`}
                    >
                      {lp.tokenSymbol ? (
                        <>
                          <span className="mr-1.5 font-sans text-xs text-muted-foreground">{lp.tokenSymbol}</span>
                          {pct(change, true)}
                        </>
                      ) : (
                        "No token"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <CalibrationBadge days={calibrating} />
          <Attribution />
        </div>
      </section>

      <section aria-labelledby="winners-heading" className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div>
          <h2 id="winners-heading" className="text-xl">Made it big</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tokens that graduated in the last 7 days and are worth at least this much now.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-sm">
            <thead>
              <tr className="border-b border-foreground text-left text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">Launchpad</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">$1M+</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">$10M+</th>
                <th scope="col" className="py-2 text-right font-medium">$50M+</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map(({ lp, p }) => {
                const w = p?.winners ?? null;
                // Results come biggest first, so a capped search can only undercount the $1M column.
                const cell = (v: number | undefined, mayBeMore = false) =>
                  w == null ? <span className="text-muted-foreground">—</span> : `${v}${mayBeMore && w.capped ? "+" : ""}`;
                return (
                  <tr key={lp.id} className="border-b border-border">
                    <th scope="row" className="py-2.5 pr-3 text-left font-medium">{lp.name}</th>
                    <td className="py-2.5 pr-3 text-right font-mono">{cell(w?.m1, true)}</td>
                    <td className="py-2.5 pr-3 text-right font-mono">{cell(w?.m10)}</td>
                    <td className="py-2.5 text-right font-mono">{cell(w?.m50)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">
            Counted from CoinGecko's pool search on each graduation DEX (PumpSwap, Raydium), matched by mint ending, with at least $20k of liquidity so paper valuations don't count.
            Value is fully diluted, which for memecoins equals market cap. Updated hourly; a + means at least that many. Meteora DBC and
            Moonshot graduates can't be told apart from other pools, so they show a dash.
          </p>
        </div>
      </section>
    </div>
  );
}
