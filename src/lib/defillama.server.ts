// DefiLlama protocol revenue (free API, no key). Used only for the revenue metric.
import type { RevenuePoint } from "./types";

export async function fetchRevenue(
  slug: string,
): Promise<{ total24h: number | null; total30d: number | null; daily: RevenuePoint[] }> {
  const res = await fetch(`https://api.llama.fi/summary/fees/${encodeURIComponent(slug)}?dataType=dailyRevenue`);
  if (!res.ok) throw new Error(`DefiLlama ${res.status}`);
  const j = (await res.json()) as { total24h?: number | null; total30d?: number | null; totalDataChart?: [number, number][] };
  const daily = (j.totalDataChart ?? []).slice(-30).map(([t, usd]) => ({ t: t * 1000, usd: Number(usd) || 0 }));
  return { total24h: j.total24h ?? null, total30d: j.total30d ?? null, daily };
}
