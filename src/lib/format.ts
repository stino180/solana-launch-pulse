export function usd(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  return `$${v.toPrecision(3)}`;
}
export const int = (v: number) => Math.round(v).toLocaleString("en-US");
export const pct = (v: number | null, signed = false) =>
  v == null ? "—" : `${signed && v > 0 ? "+" : ""}${v.toFixed(2)}%`;
export const minutes = (m: number) => (m < 60 ? `${Math.round(m)}m` : `${Math.floor(m / 60)}h ${Math.round(m % 60)}m`);
