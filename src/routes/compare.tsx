import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { pulseQuery } from "@/lib/queries";
import { LAUNCHPADS, PERIODS, type Period } from "@/lib/launchpads";
import { int, pct, usd } from "@/lib/format";
import type { LaunchpadSeries, Point } from "@/lib/types";
import { Attribution, MockNotice } from "@/components/pulse/Attribution";
import { Battery, CalibrationBadge } from "@/components/pulse/Battery";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

export const Route = createFileRoute("/compare")({
  validateSearch: (s: Record<string, unknown>): { ids: string; period: Period } => {
    const period = PERIODS.find((p) => p === s["period"]) ?? "7d";
    const ids = typeof s["ids"] === "string" ? s["ids"] : "pumpfun,letsbonk";
    return { ids, period };
  },
  loaderDeps: ({ search }) => ({ period: search.period }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(pulseQuery(deps.period)),
  head: () => ({
    meta: [
      { title: "Compare launchpads — Launchpad Pulse" },
      { name: "description", content: "Compare Solana launchpads side by side over 24h, 7d or 30d." },
      { property: "og:title", content: "Compare launchpads — Launchpad Pulse" },
      { property: "og:description", content: "Side-by-side launchpad metrics on shared charts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Compare,
  errorComponent: () => <p className="text-muted-foreground">Couldn't load the comparison. Try refreshing.</p>,
  notFoundComponent: () => <p>Not found</p>,
});

const METRICS: { key: keyof Point; label: string; fmt: (v: number) => string }[] = [
  { key: "score", label: "Health score", fmt: (v) => String(Math.round(v)) },
  { key: "newPools24h", label: "New pools (24h)", fmt: int },
  { key: "volume24hUsd", label: "Volume (24h)", fmt: usd },
  { key: "pct1mFdv", label: "% reaching $1M FDV", fmt: (v) => pct(v) },
  { key: "tokenChange7d", label: "Token 7d change", fmt: (v) => pct(v, true) },
];

function Compare() {
  const { ids, period } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(pulseQuery(period));
  const selected = ids.split(",").filter((id) => LAUNCHPADS.some((l) => l.id === id));
  const chosen = data.launchpads.filter((l) => selected.includes(l.id));

  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    if (next.length < 2) return;
    void navigate({ to: ".", search: (prev) => ({ ...prev, ids: next.join(",") }) });
  };

  return (
    <div className="space-y-6">
      <MockNotice show={data.isMock} />
      <h1 className="text-3xl font-bold tracking-tight">Compare</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {LAUNCHPADS.map((lp, i) => {
            const on = selected.includes(lp.id);
            return (
              <button
                key={lp.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(lp.id)}
                className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm", on ? "border-primary bg-accent" : "border-border text-muted-foreground")}
              >
                <span className="size-2 rounded-full" style={{ background: COLORS[i] }} />
                {lp.name}
              </button>
            );
          })}
        </div>
        <div className="inline-flex self-start rounded-md border border-border p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === period}
              onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, period: p }) })}
              className={cn("rounded px-3 py-1 font-mono text-sm", p === period ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Pick at least two launchpads.</p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {chosen.map((lp) => (
          <Card key={lp.id} className="p-4">
            <div className="mb-2 truncate font-semibold">{lp.name}</div>
            <Battery score={lp.points[lp.points.length - 1]?.score ?? 0} size="sm" />
            <div className="mt-3"><CalibrationBadge days={lp.historyDays} /></div>
          </Card>
        ))}
      </div>

      {METRICS.map((m) => (
        <MetricChart key={m.key} label={m.label} metric={m.key} fmt={m.fmt} series={chosen} period={period} />
      ))}
    </div>
  );
}

function MetricChart({ label, metric, fmt, series, period }: { label: string; metric: keyof Point; fmt: (v: number) => string; series: LaunchpadSeries[]; period: Period }) {
  const times = series[0]?.points.map((p) => p.t) ?? [];
  const rows = times.map((t, i) => {
    const row: Record<string, number | null> = { t };
    for (const s of series) {
      const v = s.points[i]?.[metric];
      row[s.id] = typeof v === "number" ? v : null;
    }
    return row;
  });
  const tick = (t: number) => (period === "24h" ? new Date(t).toISOString().slice(11, 16) : new Date(t).toISOString().slice(5, 10));
  return (
    <div>
      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold">{label}</h2>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={tick} stroke="var(--muted-foreground)" fontSize={11} />
              <YAxis tickFormatter={(v: number) => fmt(v)} stroke="var(--muted-foreground)" fontSize={11} width={64} scale={metric === "volume24hUsd" || metric === "newPools24h" ? "log" : "auto"} domain={["auto", "auto"]} allowDataOverflow />
              <Tooltip
                contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }}
                labelFormatter={(t) => new Date(Number(t)).toISOString().slice(0, 16).replace("T", " ")}
                formatter={(v, name) => [fmt(Number(v)), LAUNCHPADS.find((l) => l.id === name)?.name ?? String(name)]}
              />
              <Legend formatter={(id: string) => LAUNCHPADS.find((l) => l.id === id)?.name ?? id} />
              {series.map((s) => (
                <Line key={s.id} dataKey={s.id} stroke={COLORS[LAUNCHPADS.findIndex((l) => l.id === s.id)]} dot={false} strokeWidth={2} isAnimationActive={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Attribution />
    </div>
  );
}
