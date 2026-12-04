export const SNAPSHOT_SLOT_MS = 15 * 60 * 1000;

/** Return the start of the 15-minute UTC slot containing the given timestamp. */
export function snapshotSlotStart(timestampMs: number): number {
  return Math.floor(timestampMs / SNAPSHOT_SLOT_MS) * SNAPSHOT_SLOT_MS;
}
