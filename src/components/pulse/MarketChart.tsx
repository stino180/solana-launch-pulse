import { bandFor } from "@/lib/score";
import type { MarketPoint } from "@/lib/trend";
import { cn } from "@/lib/utils";
import { BAND_TEXT } from "./Battery";

const W = 600;
const H = 160;
const BANDS = [20, 40, 60, 80];

/** The market battery over the last 7 days, printed like a newspaper market chart. */
export function MarketChart({ points }: { points: MarketPoint[] }) {
  if (points.length < 2) {
    return <p className="text-sm text-muted-foreground">The 7-day line appears once a few hours of readings are in.</p>;
  }
  const first = points[0]!.t;
  const last = points.at(-1)!.t;
  const span = Math.max(1, last - first);
  const x = (t: number) => ((t - first) / span) * W;
  const y = (s: number) => H - (s / 100) * H;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const low = points.reduce((m, p) => (p.score < m.score ? p : m));
  const high = points.reduce((m, p) => (p.score > m.score ? p : m));
  const days = Math.round(span / 86_400_000);
  const day = (t: number) => new Date(t).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

  return (
    <figure>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-40 w-full overflow-visible"
          role="img"
          aria-label={`Market battery over ${days > 0 ? `${days} days` : "the last hours"}: low ${low.score}, high ${high.score}, now ${points.at(-1)!.score}.`}
        >
          {BANDS.map((b) => (
            <line key={b} x1={0} x2={W} y1={y(b)} y2={y(b)} className="stroke-border" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
          ))}
          <line x1={0} x2={W} y1={H} y2={H} className="stroke-foreground" vectorEffect="non-scaling-stroke" />
          <path d={path} fill="none" className="stroke-foreground" strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex flex-col justify-between text-[10px] text-muted-foreground">
          {[100, 80, 60, 40, 20, 0].map((v) => (
            <span key={v} className="-my-1.5 translate-x-full pl-1.5 font-mono leading-3">
              {v}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs text-muted-foreground">
        <span>
          {day(first)} to {day(last)} UTC, hourly
        </span>
        <span className="font-mono">
          Low <span className={cn(BAND_TEXT[bandFor(low.score)])}>{low.score}</span> · High{" "}
          <span className={cn(BAND_TEXT[bandFor(high.score)])}>{high.score}</span>
        </span>
      </figcaption>
    </figure>
  );
}
