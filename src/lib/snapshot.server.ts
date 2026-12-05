// Computes each launchpad's metrics from CoinGecko and stores a snapshot row.
import { cgFetch, type CgPool } from "./coingecko.server";
import { LAUNCHPADS } from "./launchpads";
import { computeScores } from "./score";
import { fetchRevenue } from "./defillama.server";
import { SNAPSHOT_SLOT_MS, snapshotSlotStart } from "./snapshot-slot";

const num = (v: string | null | undefined) => (v ? Number(v) || 0 : 0);
const DAY = 86_400_000;

export async function runSnapshot() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = Date.now();
  const slot = snapshotSlotStart(now);
  const slotStart = new Date(slot).toISOString();
  const slotEnd = new Date(slot + SNAPSHOT_SLOT_MS).toISOString();

  // Skip launchpads already captured in this slot. The unique index below also
  // protects against two triggers racing past this check at the same time.
  const { data: existingSnapshots, error: existingError } = await supabaseAdmin
    .from("snapshots")
    .select("launchpad_id")
    .gte("captured_at", slotStart)
    .lt("captured_at", slotEnd);
  if (existingError) throw new Error(existingError.message);
  const captured = new Set((existingSnapshots ?? []).map((row) => row.launchpad_id));
  const pendingLaunchpads = LAUNCHPADS.filter((lp) => !captured.has(lp.id));
  if (pendingLaunchpads.length === 0) {
    return { inserted: 0, topLaunches: 0, skipped: true, slot: slotStart };
  }

  // Network-wide newest pools (shared by all launchpads), used to estimate the 24h launch rate.
  const newPools: CgPool[] = [];
  for (let page = 1; page <= 3; page++) {
    const r = await cgFetch<{ data: CgPool[] }>(`/onchain/networks/solana/new_pools?page=${page}`);
    newPools.push(...r.data);
  }
  const tokenIds = pendingLaunchpads.map((l) => l.tokenCgId).filter((x): x is string => !!x);
  const markets = tokenIds.length
    ? await cgFetch<
        {
          id: string;
          current_price: number;
          price_change_percentage_7d_in_currency: number | null;
        }[]
      >(`/coins/markets?vs_currency=usd&ids=${tokenIds.join(",")}&price_change_percentage=7d`)
    : [];

  const rows = [];
  const tops = [];
  for (const lp of pendingLaunchpads) {
    // Estimate launches/24h from the newest-pools window for this DEX.
    const mine = newPools.filter((p) => p.relationships?.dex?.data?.id === lp.dexId);
    const times = mine
      .map((p) => Date.parse(p.attributes.pool_created_at ?? ""))
      .filter((t) => t > 0);
    const windowMs = times.length > 1 ? Math.max(60_000, now - Math.min(...times)) : 0;
    const newPools24h = windowMs ? Math.round((times.length / windowMs) * DAY) : times.length;

    // Top pools by 24h volume on this DEX: volume plus young pools that crossed $1M FDV.
    const pools: CgPool[] = [];
    for (let page = 1; page <= 2; page++) {
      try {
        const r = await cgFetch<{ data: CgPool[] }>(
          `/onchain/networks/solana/dexes/${lp.dexId}/pools?sort=h24_volume_usd_desc&page=${page}`,
        );
        pools.push(...r.data);
      } catch {
        break;
      }
    }
    const volume24hUsd = pools.reduce((a, p) => a + num(p.attributes.volume_usd?.h24), 0);
    const young = pools.filter((p) => {
      const c = Date.parse(p.attributes.pool_created_at ?? "");
      return c > 0 && now - c <= DAY;
    });
    const hit = young.filter((p) => num(p.attributes.fdv_usd) >= 1_000_000);
    const pct1mFdv = newPools24h > 0 ? Math.min(100, (hit.length / newPools24h) * 100) : 0;

    const m = lp.tokenCgId ? markets.find((x) => x.id === lp.tokenCgId) : undefined;
    const tokenChange7d = m?.price_change_percentage_7d_in_currency ?? null;
    let revenue: { total24h: number | null; total30d: number | null } = {
      total24h: null,
      total30d: null,
    };
    if (lp.llamaSlug) {
      try {
        revenue = await fetchRevenue(lp.llamaSlug);
      } catch (e) {
        console.error(`DefiLlama revenue failed for ${lp.id}`, e);
      }
    }
    const s = computeScores({
      newPools24h,
      volume24hUsd,
      pct1mFdv,
      tokenChange7d,
      revenue24hUsd: revenue.total24h,
    });
    rows.push({
      launchpad_id: lp.id,
      captured_at: slotStart,
      new_pools_24h: newPools24h,
      volume_24h_usd: volume24hUsd,
      pct_1m_fdv: pct1mFdv,
      token_change_7d: tokenChange7d,
      token_price_usd: m?.current_price ?? null,
      score_new_pools: s.newPools,
      score_volume: s.volume,
      score_1m_fdv: s.fdv1m,
      score_token: s.token,
      revenue_24h_usd: revenue.total24h,
      revenue_30d_usd: revenue.total30d,
      score_revenue: s.revenue,
      score: s.score,
    });
    for (const p of hit) {
      const created = Date.parse(p.attributes.pool_created_at!);
      tops.push({
        launchpad_id: lp.id,
        pool_address: p.attributes.address,
        token_name: p.attributes.name.split(" / ")[0] ?? p.attributes.name,
        token_symbol: null,
        created_at_pool: new Date(created).toISOString(),
        fdv_usd: num(p.attributes.fdv_usd),
        // Upper bound: age when first seen above $1M (snapshots run every 15 min).
        minutes_to_1m: Math.round((now - created) / 60_000),
      });
    }
  }

  const { error } = await supabaseAdmin
    .from("snapshots")
    .upsert(rows, { onConflict: "launchpad_id,captured_at", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  if (tops.length) {
    // Keep the earliest sighting: only insert pools not seen before.
    const { data: existing } = await supabaseAdmin
      .from("top_launches")
      .select("pool_address")
      .in(
        "pool_address",
        tops.map((t) => t.pool_address),
      );
    const seen = new Set((existing ?? []).map((e) => e.pool_address));
    const fresh = tops.filter((t) => !seen.has(t.pool_address));
    if (fresh.length) {
      const { error: topError } = await supabaseAdmin
        .from("top_launches")
        .upsert(fresh, { onConflict: "pool_address", ignoreDuplicates: true });
      if (topError) throw new Error(topError.message);
    }
  }
  return { inserted: rows.length, topLaunches: tops.length, skipped: false, slot: slotStart };
}
