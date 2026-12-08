import { describe, expect, it } from "vitest";
import { marketSeries, scoreChange } from "@/lib/trend";

const H = 3_600_000;

describe("scoreChange", () => {
  const points = Array.from({ length: 49 }, (_, i) => ({ t: i * 30 * 60_000, score: i }));
  it("compares with the point an hour and a day back", () => {
    expect(scoreChange(points, 1)).toBe(2);
    expect(scoreChange(points, 24)).toBe(48);
  });
  it("is null when history is too short", () => {
    expect(scoreChange(points.slice(-3), 24)).toBeNull();
    expect(scoreChange([], 1)).toBeNull();
  });
});

describe("marketSeries", () => {
  it("weights each launchpad's latest score by volume per bucket", () => {
    const a = { points: [{ t: 0, score: 80, volume24hUsd: 3 }, { t: H, score: 40, volume24hUsd: 1 }] };
    const b = { points: [{ t: 10, score: 20, volume24hUsd: 1 }] };
    expect(marketSeries([a, b])).toEqual([
      { t: 0, score: 65 },
      { t: H, score: 30 },
    ]);
  });
});
