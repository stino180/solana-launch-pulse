import { describe, expect, it } from "vitest";
import { thresholdCrossings } from "@/lib/alerts";

describe("thresholdCrossings", () => {
  it("fires when the battery crosses above X", () => {
    expect(thresholdCrossings(55, 65, 60, null)).toEqual(["above"]);
  });
  it("does not fire again while it stays above", () => {
    expect(thresholdCrossings(65, 70, 60, null)).toEqual([]);
  });
  it("fires when the battery crosses below Y", () => {
    expect(thresholdCrossings(25, 15, null, 20)).toEqual(["below"]);
  });
  it("does not fire again while it stays below", () => {
    expect(thresholdCrossings(15, 10, null, 20)).toEqual([]);
  });
  it("does not fire without a previous snapshot", () => {
    expect(thresholdCrossings(null, 90, 60, 20)).toEqual([]);
  });
  it("fires again after dropping back and re-crossing", () => {
    const series = [65, 55, 62];
    const fired = series.slice(1).flatMap((s, i) => thresholdCrossings(series[i], s, 60, null));
    expect(fired).toEqual(["above"]);
  });
});
