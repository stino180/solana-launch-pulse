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
