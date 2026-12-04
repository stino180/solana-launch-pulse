import type { LaunchpadInfo } from "./launchpads";

export type Point = {
  t: number;
  newPools24h: number;
  volume24hUsd: number;
  pct1mFdv: number;
  tokenChange7d: number | null;
  tokenPrice: number | null;
  revenue24hUsd: number | null;
  revenue30dUsd: number | null;
  sNewPools: number;
  sVolume: number;
  sFdv1m: number;
  sToken: number;
  sRevenue: number;
  score: number;
};

export type LaunchpadSeries = LaunchpadInfo & { points: Point[]; historyDays: number };

export type PulseData = { isMock: boolean; updatedAt: number; launchpads: LaunchpadSeries[] };

export type TopLaunch = {
  poolAddress: string;
  launchpadId: string;
  name: string;
  symbol: string | null;
  createdAt: number;
  fdvUsd: number;
  minutesTo1m: number;
};

export type RevenuePoint = { t: number; usd: number };
export type RevenueData = {
  isMock: boolean;
  hasSource: boolean;
  total24h: number | null;
  total30d: number | null;
  daily: RevenuePoint[];
};

export type PricePoint = { t: number; price: number };
