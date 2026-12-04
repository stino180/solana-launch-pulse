import { describe, expect, it } from "vitest";
import { bandFor, marketScore } from "@/lib/score";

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
