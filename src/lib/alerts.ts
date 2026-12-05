// Pure alert rule: fire only when the battery crosses a threshold between two snapshots.
export type AlertDirection = "above" | "below";

export function thresholdCrossings(
  prev: number | null | undefined,
  next: number,
  above: number | null | undefined,
  below: number | null | undefined,
): AlertDirection[] {
  if (prev == null) return [];
  const out: AlertDirection[] = [];
  if (above != null && prev <= above && next > above) out.push("above");
  if (below != null && prev >= below && next < below) out.push("below");
  return out;
}
