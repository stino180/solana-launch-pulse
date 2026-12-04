import { describe, expect, it } from "vitest";
import { SNAPSHOT_SLOT_MS, snapshotSlotStart } from "@/lib/snapshot-slot";

describe("snapshot slots", () => {
  it("rounds a timestamp down to its 15-minute slot", () => {
    const timestamp = Date.parse("2026-12-04T20:14:59.999Z");
    expect(new Date(snapshotSlotStart(timestamp)).toISOString()).toBe("2026-12-04T20:00:00.000Z");
  });

  it("keeps an exact slot boundary unchanged", () => {
    const timestamp = Date.parse("2026-12-04T20:15:00.000Z");
    expect(snapshotSlotStart(timestamp)).toBe(timestamp);
  });

  it("moves adjacent runs into separate slots", () => {
    const before = Date.parse("2026-12-04T20:14:59.999Z");
    expect(snapshotSlotStart(before + 1) - snapshotSlotStart(before)).toBe(SNAPSHOT_SLOT_MS);
  });
});
