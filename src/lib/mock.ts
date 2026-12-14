// Deterministic sample data shown until real snapshots exist.
import { LAUNCHPADS } from "./launchpads";
import { calibratePoints, computeScores } from "./score";
import type { LaunchpadSeries, PricePoint, RevenueData, TopLaunch } from "./types";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const BASE: Record<string, { pools: number; vol: number; pct: number; price: number | null; rev: number }> = {
  pumpfun: { pools: 17000, vol: 220e6, pct: 0.9, price: 0.0042, rev: 850_000 },
  letsbonk: { pools: 3800, vol: 55e6, pct: 0.55, price: 0.000021, rev: 32_000 },
  "meteora-dbc": { pools: 2600, vol: 38e6, pct: 0.7, price: 0.48, rev: 8_000 },
  moonshot: { pools: 140, vol: 1.6e6, pct: 0.2, price: null, rev: 40 },
};

const STEP = 15 * 60 * 1000;
export const nowSlot = () => Math.floor(Date.now() / STEP) * STEP;

export function mockSeries(days: number, stepMinutes = 60): LaunchpadSeries[] {
  const end = nowSlot();
  const step = stepMinutes * 60 * 1000;
  const baselineDays = Math.max(days, 7);
  const n = Math.round((baselineDays * 24 * 60) / stepMinutes) + 1;
  return LAUNCHPADS.map((lp) => {
    const b = BASE[lp.id] ?? { pools: 100, vol: 1e6, pct: 0.1, price: null, rev: 1000 };
    const r = rng(hash(lp.id));
    const points = Array.from({ length: n }, (_, i) => {
      const t = end - (n - 1 - i) * step;
      const day = Math.sin(t / 8.64e7 * Math.PI * 2 + hash(lp.id));
      const trend = Math.sin(t / 6e8 + hash(lp.id) % 7);
      const k = 1 + 0.25 * day + 0.2 * trend + (r() - 0.5) * 0.15;
      const newPools24h = Math.round(b.pools * k);
      const volume24hUsd = b.vol * k * (1 + (r() - 0.5) * 0.2);
      const gradRate = Math.max(0, b.pct * (1 + 0.4 * trend + (r() - 0.5) * 0.3));
      const tokenChange7d = b.price == null ? null : 18 * trend + (r() - 0.5) * 6;
      const tokenPrice = b.price == null ? null : b.price * (1 + 0.15 * trend + (r() - 0.5) * 0.03);
      const revenue24hUsd = b.rev * k;
      const revenue30dUsd = b.rev * 30 * (1 + 0.2 * trend);
      const s = computeScores({ newPools24h, volume24hUsd, gradRate, tokenChange7d, revenue24hUsd });
      return {
        t, newPools24h, volume24hUsd, gradRate,
        winners: b.pct > 0 ? { m1: Math.round(b.pct * 40 * k), m10: Math.round(b.pct * 6 * k), m50: Math.round(b.pct * 1.5 * k), capped: false } : null,
        tokenChange7d, tokenPrice, revenue24hUsd, revenue30dUsd,
        sNewPools: s.newPools, sVolume: s.volume, sGrad: s.grad, sToken: s.token, sRevenue: s.revenue, score: s.score,
      };
    });
    const calibrated = calibratePoints(points, end);
    return {
      ...lp,
      historyDays: calibrated.historyDays,
      points: calibrated.points.filter((p) => p.t >= end - days * 86_400_000),
    };
  });
}

export function mockRevenue(id: string): RevenueData {
  const b = BASE[id];
  if (!b) return { isMock: true, hasSource: false, total24h: null, total30d: null, daily: [] };
  const r = rng(hash(id) + 9);
  const end = nowSlot();
  const daily = Array.from({ length: 30 }, (_, i) => ({ t: end - (29 - i) * 86_400_000, usd: b.rev * (0.7 + r() * 0.6) }));
  return { isMock: true, hasSource: true, total24h: daily[29]!.usd, total30d: daily.reduce((a, d) => a + d.usd, 0), daily };
}

export function mockPrices(tokenCgId: string, days: number): PricePoint[] {
  const s = mockSeries(days, days > 7 ? 240 : 60).find((l) => l.tokenCgId === tokenCgId);
  return (s?.points ?? []).filter((p) => p.tokenPrice != null).map((p) => ({ t: p.t, price: p.tokenPrice! }));
}

const NAMES = ["Goblin Cat", "Based Toad", "SOLjak", "Pengu Bros", "Moon Hamster", "Zoomer Dog", "Gigachud", "Fren Frog", "Rizzard", "Chill Otter", "Toasty", "Wif Hat 2", "Bonkers", "Slurp", "Mewtwo Inu"];

export function mockTopLaunches(): TopLaunch[] {
  const r = rng(42);
  const end = nowSlot();
  return NAMES.map((name, i) => {
    const lp = LAUNCHPADS[Math.floor(r() * 3)] ?? LAUNCHPADS[0]!;
    const minutesTo1m = Math.round(4 + r() * 300);
    return {
      poolAddress: `mock${i}`,
      launchpadId: lp.id,
      name,
      symbol: name.replace(/[^A-Za-z]/g, "").slice(0, 5).toUpperCase(),
      createdAt: end - Math.round(r() * 20 * 3600e3),
      fdvUsd: 1e6 + r() * 2.4e7,
      minutesTo1m,
    };
  }).sort((a, b) => a.minutesTo1m - b.minutesTo1m);
}
