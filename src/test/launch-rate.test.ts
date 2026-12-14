import { describe, expect, it } from "vitest";

import type { CgPool } from "@/lib/coingecko.server";
import { sampleRate } from "@/lib/snapshot.server";

const now = Date.parse("2026-12-07T12:00:00Z");
const pool = (minutesAgo: number): CgPool => ({
  id: String(minutesAgo),
  attributes: {
    address: String(minutesAgo),
    name: "X / SOL",
    pool_created_at: new Date(now - minutesAgo * 60_000).toISOString(),
    fdv_usd: null,
  },
});

describe("sampleRate", () => {
  it("scales the sample to launches per day", () => {
    // 200 pools spread over the last 10 minutes = 20 a minute = 28,800 a day.
    const pools = Array.from({ length: 200 }, (_, i) => pool((i + 1) * 0.05));
    expect(sampleRate(pools, now)).toBe(28_800);
  });

  it("handles tiny samples", () => {
    expect(sampleRate([], now)).toBe(0);
    expect(sampleRate([pool(5)], now)).toBe(1);
  });

  it("ignores pools with no creation time", () => {
    const broken = { ...pool(1), attributes: { ...pool(1).attributes, pool_created_at: null } };
    expect(sampleRate([broken, pool(30), pool(60)], now)).toBe(48);
  });
});

import { graduationRate } from "@/lib/snapshot.server";

describe("graduationRate", () => {
  const pool = (dex: string, mint: string) =>
    ({ attributes: { address: mint, name: "X / SOL", pool_created_at: null, fdv_usd: null }, relationships: { dex: { data: { id: dex } }, base_token: { data: { id: `solana_${mint}` } } } }) as never;
  const pump = { dexId: "pump-fun", gradDexIds: ["pumpswap"], mintSuffix: "pump" };

  it("counts only graduates with the launchpad's mint ending", () => {
    const pools = [
      ...Array.from({ length: 100 }, (_, i) => pool("pump-fun", `a${i}pump`)),
      pool("pumpswap", "graduatedpump"),
      pool("pumpswap", "washtradedXYZ"),
    ];
    expect(graduationRate(pools, pump)).toBe(1);
  });
  it("is 0 with no launches or no graduation DEX", () => {
    expect(graduationRate([pool("pumpswap", "xpump")], pump)).toBe(0);
    expect(graduationRate([pool("moonshot", "a")], { dexId: "moonshot", gradDexIds: [], mintSuffix: null })).toBe(0);
  });
});

import { valueLadder } from "@/lib/snapshot.server";

describe("valueLadder", () => {
  it("counts each token once, at its best pool, per threshold", () => {
    expect(
      valueLadder([
        { mint: "apump", fdv: 1_200_000 },
        { mint: "apump", fdv: 12_000_000 },
        { mint: "bpump", fdv: 60_000_000 },
        { mint: "cpump", fdv: 900_000 },
        { mint: "", fdv: 99_000_000 },
      ]),
    ).toEqual({ m1: 2, m10: 2, m50: 1 });
  });
});
