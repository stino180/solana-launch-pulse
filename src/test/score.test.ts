import { describe, expect, it } from "vitest";
import { bandFor, blendSubScore, marketScore, overallScore, relativeScore, relativeWeight, scoreRevenue } from "@/lib/score";

describe("relative baseline scoring", () => {
  it("returns 50 for flat history", () => {
    expect(relativeScore(12, [12, 12, 12])).toBe(50);
  });

  it("caps the relative weight at 0.7", () => {
    expect(relativeWeight(7)).toBe(0.7);
    expect(relativeWeight(30)).toBe(0.7);
  });

  it("keeps the current absolute score with zero history", () => {
    expect(blendSubScore(63, 5, 0)).toBe(63);
  });

  it("blends absolute and relative scores by days of history", () => {
    expect(blendSubScore(40, 80, 3)).toBe(52);
  });
});

describe("battery bands", () => {
  it("maps scores to the requested labels", () => {
    expect(bandFor(0)).toBe("Dead");
    expect(bandFor(19)).toBe("Dead");
    expect(bandFor(20)).toBe("Cooling");
    expect(bandFor(39)).toBe("Cooling");
    expect(bandFor(40)).toBe("Steady");
    expect(bandFor(59)).toBe("Steady");
    expect(bandFor(60)).toBe("Busy");
    expect(bandFor(79)).toBe("Busy");
    expect(bandFor(80)).toBe("Mania");
    expect(bandFor(100)).toBe("Mania");
  });
  it("weights the market battery by volume", () => {
    expect(marketScore([{ score: 90, volume: 3 }, { score: 10, volume: 1 }])).toBe(70);
  });
});

describe("protocol revenue metric", () => {
  it("uses the new weights", () => {
    expect(overallScore({ newPools: 100, volume: 0, fdv1m: 0, token: 0, revenue: 0 })).toBe(30);
    expect(overallScore({ newPools: 0, volume: 0, fdv1m: 0, token: 0, revenue: 100 })).toBe(10);
    expect(overallScore({ newPools: 100, volume: 100, fdv1m: 100, token: 100, revenue: 100 })).toBe(100);
  });
  it("is neutral 50 when a launchpad has no revenue data", () => {
    expect(scoreRevenue(null)).toBe(50);
  });
});
