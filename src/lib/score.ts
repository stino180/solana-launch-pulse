// Pure scoring rules for the Launchpad Pulse battery (0-100).
import type { Point } from "./types";

export type Band = "Dead" | "Cooling" | "Steady" | "Busy" | "Mania";

export function bandFor(score: number): Band {
  if (score >= 80) return "Mania";
  if (score >= 60) return "Busy";
  if (score >= 40) return "Steady";
  if (score >= 20) return "Cooling";
  return "Dead";
}

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

/** Score a value against its own baseline; an empty or flat baseline is neutral. */
export function relativeScore(value: number, history: number[]): number {
  const values = history.filter(Number.isFinite);
  if (values.length === 0 || !Number.isFinite(value)) return 50;
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return 50;
  return clamp(((value - min) / (max - min)) * 100);
}

/** Relative scoring ramps up by 10% per day and never exceeds 70%. */
export function relativeWeight(daysOfHistory: number): number {
  const days = Number.isFinite(daysOfHistory) ? Math.max(0, daysOfHistory) : 0;
  return Math.min(0.7, 0.1 * days);
}

export function blendSubScore(absolute: number, relative: number, daysOfHistory: number): number {
  const weight = relativeWeight(daysOfHistory);
  return clamp((1 - weight) * absolute + weight * relative);
}

function logScale(v: number, lo: number, hi: number): number {
  if (!(v > lo)) return 0;
  return clamp((100 * Math.log(v / lo)) / Math.log(hi / lo));
}

/** New pools in 24h: 10 → 0, 30,000 → 100 (log). */
export const scoreNewPools = (n: number) => logScale(n, 10, 30_000);
/** 24h volume in USD: $100k → 0, $500M → 100 (log). */
export const scoreVolume = (usd: number) => logScale(usd, 100_000, 500_000_000);
/** % of launches that graduate off the bonding curve: 0% → 0, 2% → 100 (linear). */
/** Not measured for this launchpad (null) → neutral 50. */
export const scoreGrad = (pct: number | null) => (pct == null ? 50 : clamp((pct / 2) * 100));
/** Launchpad token 7d change: -30% → 0, +30% → 100; no token → 50. */
export const scoreToken = (change: number | null) =>
  change == null ? 50 : clamp(((change + 30) / 60) * 100);

/** 24h protocol revenue in USD: $1k → 0, $1M → 100 (log); no DefiLlama data → 50. */
export const scoreRevenue = (usd: number | null) => (usd == null ? 50 : logScale(usd, 1_000, 1_000_000));

export type SubScores = { newPools: number; volume: number; grad: number; token: number; revenue: number };

export function overallScore(s: SubScores): number {
  return clamp(0.3 * s.newPools + 0.3 * s.volume + 0.2 * s.grad + 0.1 * s.token + 0.1 * s.revenue);
}

export function computeScores(m: {
  newPools24h: number;
  volume24hUsd: number;
  gradRate: number | null;
  tokenChange7d: number | null;
  revenue24hUsd: number | null;
}): SubScores & { score: number } {
  const s: SubScores = {
    newPools: scoreNewPools(m.newPools24h),
    volume: scoreVolume(m.volume24hUsd),
    grad: scoreGrad(m.gradRate),
    token: scoreToken(m.tokenChange7d),
    revenue: scoreRevenue(m.revenue24hUsd),
  };
  return { ...s, score: overallScore(s) };
}

const BASELINE_MS = 7 * 86_400_000;

/** Blend every point with the launchpad's current seven-day baseline. */
export function calibratePoints(points: Point[], end: number): { points: Point[]; historyDays: number } {
  const baseline = points.filter((p) => p.t <= end && p.t >= end - BASELINE_MS);
  const historyDays = Math.min(7, new Set(baseline.map((p) => new Date(p.t).toISOString().slice(0, 10))).size);
  const history = {
    newPools: baseline.map((p) => p.newPools24h),
    volume: baseline.map((p) => p.volume24hUsd),
    grad: baseline.map((p) => p.gradRate),
    token: baseline.flatMap((p) => (p.tokenChange7d == null ? [] : [p.tokenChange7d])),
    revenue: baseline.flatMap((p) => (p.revenue24hUsd == null ? [] : [p.revenue24hUsd])),
  };

  return {
    historyDays,
    points: points.map((p) => {
      const s: SubScores = {
        newPools: blendSubScore(p.sNewPools, relativeScore(p.newPools24h, history.newPools), historyDays),
        volume: blendSubScore(p.sVolume, relativeScore(p.volume24hUsd, history.volume), historyDays),
        grad: blendSubScore(p.sGrad, relativeScore(p.gradRate, history.grad), historyDays),
        token: blendSubScore(
          p.sToken,
          p.tokenChange7d == null ? 50 : relativeScore(p.tokenChange7d, history.token),
          historyDays,
        ),
        revenue: blendSubScore(
          p.sRevenue,
          p.revenue24hUsd == null ? 50 : relativeScore(p.revenue24hUsd, history.revenue),
          historyDays,
        ),
      };
      return {
        ...p, sNewPools: s.newPools, sVolume: s.volume, sGrad: s.grad, sToken: s.token, sRevenue: s.revenue,
        score: overallScore(s),
      };
    }),
  };
}

/** Market battery: launchpad scores weighted by their 24h volume. */
export function marketScore(items: { score: number; volume: number }[]): number {
  if (items.length === 0) return 0;
  const total = items.reduce((a, i) => a + i.volume, 0);
  if (total <= 0) return clamp(items.reduce((a, i) => a + i.score, 0) / items.length);
  return clamp(items.reduce((a, i) => a + i.score * i.volume, 0) / total);
}
