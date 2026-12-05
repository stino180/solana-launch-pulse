import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { pulseQuery } from "@/lib/queries";
import { marketScore } from "@/lib/score";
import { verdict } from "@/lib/verdict";
import { int, pct, usd } from "@/lib/format";
import { Battery, BandLegend, CalibrationBadge } from "@/components/pulse/Battery";
import { Attribution, MockNotice } from "@/components/pulse/Attribution";
import { Card } from "@/components/ui/card";
import { StarButton, useWatchlist } from "@/components/pulse/StarButton";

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

  return (
    <div className="space-y-6">
      <MockNotice show={data.isMock} />
      <p className="text-lg font-medium sm:text-xl">
        {verdict(market, leader ? { name: leader.lp.name, score: leader.p?.score ?? 0 } : undefined)}
      </p>

      <Card className="p-5 sm:p-8">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h1 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Market battery</h1>
          <span className="font-mono text-xs text-muted-foreground">
            {new Date(data.updatedAt).toISOString().slice(11, 16)} UTC
          </span>
        </div>
        <Battery score={market} size="lg" />
        <div className="mt-4"><BandLegend /></div>
      </Card>

      <div>
        <div className="grid gap-4 sm:grid-cols-2">
          {ordered.map(({ lp, p }) => (
            <Link key={lp.id} to="/lp/$id" params={{ id: lp.id }} className="group">
              <Card className="h-full p-5 transition-colors group-hover:border-primary/60">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1">
                    <StarButton launchpadId={lp.id} name={lp.name} />
                    <h2 className="truncate text-lg font-semibold">{lp.name}</h2>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground group-hover:text-primary">Details →</span>
                </div>
                <Battery score={p?.score ?? 0} size="md" />
                <div className="mt-3"><CalibrationBadge days={lp.historyDays} /></div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <Stat label="New pools 24h" value={int(p?.newPools24h ?? 0)} />
                  <Stat label="Volume 24h" value={usd(p?.volume24hUsd ?? 0)} />
                  <Stat label="Reach $1M FDV" value={pct(p?.pct1mFdv ?? 0)} />
                  <Stat
                    label={`${lp.tokenSymbol ?? "Token"} 7d`}
                    value={lp.tokenSymbol ? pct(p?.tokenChange7d ?? null, true) : "No token"}
                    tone={p?.tokenChange7d == null ? undefined : p.tokenChange7d >= 0 ? "up" : "down"}
                  />
                </dl>
              </Card>
            </Link>
          ))}
        </div>
        <Attribution />
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" | undefined }) {
  return (
    <div className="min-w-0 rounded-md bg-muted/50 px-3 py-2">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd className={`font-mono text-base font-semibold tabular-nums ${tone === "up" ? "text-band-busy" : tone === "down" ? "text-band-dead" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
