// Pure scoring rules for the Launchpad Pulse battery (0-100).
export type Band = "Dead" | "Cooling" | "Steady" | "Busy" | "Mania";

export function bandFor(score: number): Band {
  if (score >= 80) return "Mania";
  if (score >= 60) return "Busy";
  if (score >= 40) return "Steady";
  if (score >= 20) return "Cooling";
  return "Dead";
}

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

function logScale(v: number, lo: number, hi: number): number {
  if (!(v > lo)) return 0;
  return clamp((100 * Math.log(v / lo)) / Math.log(hi / lo));
}

/** New pools in 24h: 10 → 0, 30,000 → 100 (log). */
export const scoreNewPools = (n: number) => logScale(n, 10, 30_000);
/** 24h volume in USD: $100k → 0, $500M → 100 (log). */
export const scoreVolume = (usd: number) => logScale(usd, 100_000, 500_000_000);
/** % of new tokens reaching $1M FDV: 0% → 0, 2% → 100 (linear). */
export const scoreFdv1m = (pct: number) => clamp((pct / 2) * 100);
/** Launchpad token 7d change: -30% → 0, +30% → 100; no token → 50. */
export const scoreToken = (change: number | null) =>
  change == null ? 50 : clamp(((change + 30) / 60) * 100);

export type SubScores = { newPools: number; volume: number; fdv1m: number; token: number };

export function overallScore(s: SubScores): number {
  return clamp(0.35 * s.newPools + 0.35 * s.volume + 0.2 * s.fdv1m + 0.1 * s.token);
}

export function computeScores(m: {
  newPools24h: number;
  volume24hUsd: number;
  pct1mFdv: number;
  tokenChange7d: number | null;
}): SubScores & { score: number } {
  const s: SubScores = {
    newPools: scoreNewPools(m.newPools24h),
    volume: scoreVolume(m.volume24hUsd),
    fdv1m: scoreFdv1m(m.pct1mFdv),
    token: scoreToken(m.tokenChange7d),
  };
  return { ...s, score: overallScore(s) };
}

/** Market battery: launchpad scores weighted by their 24h volume. */
export function marketScore(items: { score: number; volume: number }[]): number {
  if (items.length === 0) return 0;
  const total = items.reduce((a, i) => a + i.volume, 0);
  if (total <= 0) return clamp(items.reduce((a, i) => a + i.score, 0) / items.length);
  return clamp(items.reduce((a, i) => a + i.score * i.volume, 0) / total);
}
