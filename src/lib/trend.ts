// Pure helpers for how the batteries moved: 1h/24h changes and the 7-day market line.
import { marketScore } from "./score";
import type { Point } from "./types";

const HOUR = 3_600_000;

/**
 * How many points the score moved over the last `hours`: the latest score minus the score at
 * the last point at or before that time. Null when the history doesn't reach back that far.
 */
export function scoreChange(points: Pick<Point, "t" | "score">[], hours: number): number | null {
  const latest = points.at(-1);
  if (!latest) return null;
  const target = latest.t - hours * HOUR;
  let before: Pick<Point, "t" | "score"> | undefined;
  for (const p of points) {
    if (p.t <= target) before = p;
    else break;
  }
  // A point far older than asked for would overstate the change; allow a little slack.
  if (!before || target - before.t > Math.max(HOUR, hours * HOUR * 0.25)) return null;
  return Math.round(latest.score - before.score);
}

export type MarketPoint = { t: number; score: number };

/**
 * The market battery over time: for each moment, every launchpad's latest known score weighted
 * by its 24h volume (the same rule as the headline battery). One point per `bucketMs`.
 */
export function marketSeries(
  launchpads: { points: Pick<Point, "t" | "score" | "volume24hUsd">[] }[],
  bucketMs = HOUR,
): MarketPoint[] {
  const times = new Set<number>();
  for (const lp of launchpads) for (const p of lp.points) times.add(Math.floor(p.t / bucketMs) * bucketMs);
  const buckets = [...times].sort((a, b) => a - b);
  const cursor = launchpads.map(() => -1);
  const out: MarketPoint[] = [];
  for (const start of buckets) {
    const end = start + bucketMs;
    const items: { score: number; volume: number }[] = [];
    launchpads.forEach((lp, i) => {
      let c = cursor[i] ?? -1;
      while (c + 1 < lp.points.length && (lp.points[c + 1]?.t ?? Infinity) < end) c++;
      cursor[i] = c;
      const p = lp.points[c];
      if (p) items.push({ score: p.score, volume: p.volume24hUsd });
    });
    if (items.length > 0) out.push({ t: start, score: marketScore(items) });
  }
  return out;
}
