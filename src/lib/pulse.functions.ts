import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { LAUNCHPADS, PERIODS, periodDays } from "./launchpads";
import type { PulseData, Point, PricePoint, RevenueData, TopLaunch } from "./types";
import { mockPrices, mockRevenue, mockSeries, mockTopLaunches } from "./mock";
import { fetchRevenue } from "./defillama.server";
import { publicDb } from "./db.server";
import { cgFetch } from "./coingecko.server";
import { calibratePoints } from "./score";

const n = (v: unknown) => (v == null ? 0 : Number(v));

/** Downsample to at most `max` points, keeping the latest. */
function thin(points: Point[], max: number): Point[] {
  if (points.length <= max) return points;
  const step = points.length / max;
  const out: Point[] = [];
  for (let i = 0; i < max; i++) out.push(points[Math.floor(i * step)]!);
  out[out.length - 1] = points[points.length - 1]!;
  return out;
}

export const getPulse = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ period: z.enum(PERIODS) }).parse(d))
  .handler(async ({ data }): Promise<PulseData> => {
    const days = periodDays(data.period);
    const measuredAt = Date.now();
    const since = new Date(measuredAt - Math.max(days, 7) * 86_400_000).toISOString();
    try {
      const db = publicDb();
      const rows: Record<string, unknown>[] = [];
      for (let from = 0; from < 20_000; from += 1000) {
        const { data: page, error } = await db
          .from("snapshots")
          .select("*")
          .gte("captured_at", since)
          .order("captured_at", { ascending: true })
          .range(from, from + 999);
        if (error) throw error;
        rows.push(...(page ?? []));
        if (!page || page.length < 1000) break;
      }
      if (rows.length === 0) throw new Error("no snapshots");
      const launchpads = LAUNCHPADS.map((lp) => {
        const rawPoints = rows
          .filter((r) => r["launchpad_id"] === lp.id)
          .map((r) => ({
            t: Date.parse(String(r["captured_at"])),
            newPools24h: n(r["new_pools_24h"]),
            volume24hUsd: n(r["volume_24h_usd"]),
            gradRate: n(r["pct_1m_fdv"]),
            winners:
              r["winners_1m"] == null
                ? null
                : {
                    m1: n(r["winners_1m"]),
                    m10: n(r["winners_10m"]),
                    m50: n(r["winners_50m"]),
                    capped: r["winners_capped"] === true,
                  },
            tokenChange7d: r["token_change_7d"] == null ? null : n(r["token_change_7d"]),
            tokenPrice: r["token_price_usd"] == null ? null : n(r["token_price_usd"]),
            revenue24hUsd: r["revenue_24h_usd"] == null ? null : n(r["revenue_24h_usd"]),
            revenue30dUsd: r["revenue_30d_usd"] == null ? null : n(r["revenue_30d_usd"]),
            sNewPools: n(r["score_new_pools"]),
            sVolume: n(r["score_volume"]),
            sGrad: n(r["score_1m_fdv"]),
            sToken: n(r["score_token"]),
            sRevenue: r["score_revenue"] == null ? 50 : n(r["score_revenue"]),
            score: n(r["score"]),
          }));
        const calibrated = calibratePoints(rawPoints, measuredAt);
        return { ...lp, historyDays: calibrated.historyDays, points: thin(calibrated.points, 200) };
      });
      return { isMock: false, updatedAt: measuredAt, launchpads };
    } catch {
      return { isMock: true, updatedAt: Date.now(), launchpads: mockSeries(days, days > 7 ? 240 : days > 1 ? 60 : 15) };
    }
  });

export const getTokenPrices = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ tokenCgId: z.string().regex(/^[a-z0-9-]+$/), days: z.number().int().min(1).max(30) }).parse(d))
  .handler(async ({ data }): Promise<{ isMock: boolean; prices: PricePoint[] }> => {
    try {
      const r = await cgFetch<{ prices: [number, number][] }>(
        `/coins/${data.tokenCgId}/market_chart?vs_currency=usd&days=${data.days}`,
      );
      return { isMock: false, prices: r.prices.map(([t, price]) => ({ t, price })) };
    } catch {
      return { isMock: true, prices: mockPrices(data.tokenCgId, data.days) };
    }
  });

export const getRevenue = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().max(40) }).parse(d))
  .handler(async ({ data }): Promise<RevenueData> => {
    const lp = LAUNCHPADS.find((l) => l.id === data.id);
    if (!lp?.llamaSlug) return { isMock: false, hasSource: false, total24h: null, total30d: null, daily: [] };
    try {
      const r = await fetchRevenue(lp.llamaSlug);
      return { isMock: false, hasSource: true, ...r };
    } catch {
      return mockRevenue(lp.id);
    }
  });

export const getTopLaunches = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ isMock: boolean; launches: TopLaunch[] }> => {
    try {
      const since = new Date(Date.now() - 86_400_000).toISOString();
      const { data, error } = await publicDb()
        .from("top_launches")
        .select("*")
        .gte("created_at_pool", since)
        .order("minutes_to_1m", { ascending: true })
        .limit(50);
      if (error) throw error;
      if (!data || data.length === 0) throw new Error("empty");
      return {
        isMock: false,
        launches: data.map((r) => ({
          poolAddress: r.pool_address,
          launchpadId: r.launchpad_id,
          name: r.token_name,
          symbol: r.token_symbol,
          createdAt: Date.parse(r.created_at_pool),
          fdvUsd: Number(r.fdv_usd),
          minutesTo1m: Number(r.minutes_to_1m),
        })),
      };
    } catch {
      return { isMock: true, launches: mockTopLaunches() };
    }
  },
);
