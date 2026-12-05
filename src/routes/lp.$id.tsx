import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { pricesQuery, pulseQuery, revenueQuery } from "@/lib/queries";
import { LAUNCHPADS } from "@/lib/launchpads";
import { int, pct, usd } from "@/lib/format";
import type { Point } from "@/lib/types";
import { Battery, CalibrationBadge } from "@/components/pulse/Battery";
import { Sparkline } from "@/components/pulse/Sparkline";
import { Attribution, MockNotice } from "@/components/pulse/Attribution";
import { Card } from "@/components/ui/card";
import { AlertSettings } from "@/components/pulse/AlertSettings";
import { StarButton } from "@/components/pulse/StarButton";

export const Route = createFileRoute("/lp/$id")({
  loader: async ({ context, params }) => {
    const lp = LAUNCHPADS.find((l) => l.id === params.id);
    if (!lp) throw notFound();
    await Promise.all([
      context.queryClient.ensureQueryData(pulseQuery("7d")),
      context.queryClient.ensureQueryData(revenueQuery(lp.id)),
      lp.tokenCgId ? context.queryClient.ensureQueryData(pricesQuery(lp.tokenCgId, 7)) : null,
    ]);
    return { name: lp.name };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.name} health — Launchpad Pulse` : "Launchpad — Launchpad Pulse" },
      { name: "description", content: `7-day activity, sub-scores and token price for ${loaderData?.name ?? "this launchpad"}.` },
      { property: "og:title", content: `${loaderData?.name ?? "Launchpad"} — Launchpad Pulse` },
      { property: "og:description", content: "7-day launchpad activity and health score." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Detail,
  errorComponent: () => <p className="text-muted-foreground">Couldn't load this launchpad. Try refreshing.</p>,
  notFoundComponent: () => (
    <div className="space-y-2">
      <p>That launchpad isn't tracked.</p>
      <Link to="/" className="text-primary underline">Back to overview</Link>
    </div>
  ),
});

type MetricDef = { label: string; value: (p: Point) => number; fmt: (v: number) => string; score: (p: Point) => number; color: string };

function Detail() {
  const { id } = Route.useParams();
  const lp = LAUNCHPADS.find((l) => l.id === id)!;
  const { data } = useSuspenseQuery(pulseQuery("7d"));
  const series = data.launchpads.find((l) => l.id === id);
  const points = series?.points ?? [];
  const p = points[points.length - 1];

  const metrics: MetricDef[] = [
    { label: "New pools (24h)", value: (x) => x.newPools24h, fmt: int, score: (x) => x.sNewPools, color: "var(--chart-1)" },
    { label: "Volume (24h)", value: (x) => x.volume24hUsd, fmt: usd, score: (x) => x.sVolume, color: "var(--chart-2)" },
    { label: "New tokens reaching $1M FDV", value: (x) => x.pct1mFdv, fmt: (v) => pct(v), score: (x) => x.sFdv1m, color: "var(--chart-3)" },
    {
      label: `${lp.tokenSymbol ?? "Launchpad token"} 7d change`,
      value: (x) => x.tokenChange7d ?? 0,
      fmt: (v) => (lp.tokenSymbol ? pct(v, true) : "No token"),
      score: (x) => x.sToken,
      color: "var(--chart-4)",
    },
  ];

  return (
    <div className="space-y-6">
      <MockNotice show={data.isMock} />
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">← Overview</Link>
        <div className="mt-2 flex items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tight">{lp.name}</h1>
          <StarButton launchpadId={lp.id} name={lp.name} />
        </div>
      </div>
      <Card className="p-5 sm:p-6">
        <Battery score={p?.score ?? 0} size="lg" />
        <div className="mt-4"><CalibrationBadge days={series?.historyDays ?? 0} /></div>
      </Card>
      <AlertSettings launchpadId={lp.id} />

      <div>
        <div className="grid gap-4 sm:grid-cols-2">
          {metrics.map((m) => (
            <Card key={m.label} className="p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-sm text-muted-foreground">{m.label}</h2>
                  <div className="font-mono text-2xl font-bold tabular-nums">{p ? m.fmt(m.value(p)) : "—"}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Sub-score</div>
                  <div className="font-mono text-xl font-bold">{p ? m.score(p) : 0}</div>
                </div>
              </div>
              <div className="mt-3"><Sparkline data={points.map(m.value)} color={m.color} /></div>
              <div className="text-[11px] text-muted-foreground">Last 7 days</div>
            </Card>
          ))}
        </div>
        <Attribution />
      </div>

      <RevenueCard id={lp.id} subScore={p?.sRevenue ?? 50} />

      {lp.tokenCgId ? <PriceChart tokenCgId={lp.tokenCgId} symbol={lp.tokenSymbol ?? ""} /> : (
        <Card className="p-5 text-sm text-muted-foreground">{lp.name} has no launchpad token, so its token sub-score sits at a neutral 50.</Card>
      )}
    </div>
  );
}

function RevenueCard({ id, subScore }: { id: string; subScore: number }) {
  const { data } = useSuspenseQuery(revenueQuery(id));
  return (
    <div>
      <Card className="p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <h2 className="min-w-0 truncate text-sm text-muted-foreground">
            Protocol revenue {data.isMock && <span className="text-band-steady">(sample)</span>}
          </h2>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Sub-score</div>
            <div className="font-mono text-xl font-bold">{subScore}</div>
          </div>
        </div>
        {data.hasSource ? (
          <>
            <div className="mt-1 grid grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] text-muted-foreground">Last 24h</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{data.total24h == null ? "—" : usd(data.total24h)}</div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">Last 30d</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{data.total30d == null ? "—" : usd(data.total30d)}</div>
              </div>
            </div>
            <div className="mt-3"><Sparkline data={data.daily.map((d) => d.usd)} color="var(--chart-5)" /></div>
            <div className="text-[11px] text-muted-foreground">Daily revenue, last 30 days</div>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No revenue data for this launchpad, so its revenue sub-score sits at a neutral 50.</p>
        )}
      </Card>
      <p className="mt-2 text-right text-[11px] text-muted-foreground">
        Revenue data:{" "}
        <a href="https://defillama.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">DefiLlama</a>
      </p>
    </div>
  );
}

function PriceChart({ tokenCgId, symbol }: { tokenCgId: string; symbol: string }) {
  const { data } = useSuspenseQuery(pricesQuery(tokenCgId, 7));
  const rows = data.prices;
  return (
    <div>
      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold">{symbol} price · 7 days {data.isMock && <span className="text-band-steady">(sample)</span>}</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={(t: number) => new Date(t).toISOString().slice(5, 10)} stroke="var(--muted-foreground)" fontSize={11} />
              <YAxis domain={["auto", "auto"]} tickFormatter={(v: number) => usd(v)} stroke="var(--muted-foreground)" fontSize={11} width={64} />
              <Tooltip
                contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }}
                labelFormatter={(t) => new Date(Number(t)).toISOString().slice(0, 16).replace("T", " ")}
                formatter={(v) => [usd(Number(v)), "Price"]}
              />
              <Area dataKey="price" stroke="var(--primary)" fill="url(#pg)" strokeWidth={2} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Attribution />
    </div>
  );
}
