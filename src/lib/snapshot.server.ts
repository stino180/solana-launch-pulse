// Computes each launchpad's metrics from CoinGecko and stores a snapshot row.
import { cgFetch, type CgPool } from "./coingecko.server";
import { LAUNCHPADS } from "./launchpads";
import { computeScores } from "./score";
import { fetchRevenue } from "./defillama.server";
import { SNAPSHOT_SLOT_MS, snapshotSlotStart } from "./snapshot-slot";
import { thresholdCrossings } from "./alerts";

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
    // Launches/24h from this launchpad's own newest pools (Analyst plan and up). On a Demo key,
    // estimate from the network-wide newest-pools window instead, where Pump.fun crowds out the rest.
    const newPools24h =
      (await countNewPools24h(lp.dexId, now)) ??
      estimateRate(
        newPools.filter((p) => p.relationships?.dex?.data?.id === lp.dexId),
        now,
      );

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

  const { data: written, error } = await supabaseAdmin
    .from("snapshots")
    .upsert(rows, { onConflict: "launchpad_id,captured_at", ignoreDuplicates: true })
    .select("launchpad_id, score");
  if (error) throw new Error(error.message);
  let alerts = 0;
  try {
    alerts = await recordAlerts(supabaseAdmin, written ?? [], slotStart);
  } catch (e) {
    console.error("alert recording failed", e);
  }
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
  return { inserted: rows.length, topLaunches: tops.length, alerts, skipped: false, slot: slotStart };
}

// Pools created in the last 24h, as a count or a rate estimated from up to 3 pages of the newest.
function estimateRate(pools: CgPool[], now: number): number {
  const times = pools.map((p) => Date.parse(p.attributes.pool_created_at ?? "")).filter((t) => t > 0);
  const windowMs = times.length > 1 ? Math.max(60_000, now - Math.min(...times)) : 0;
  return windowMs ? Math.round((times.length / windowMs) * DAY) : times.length;
}

const PAGE = 20;

/** This DEX's pools created in the last 24 hours via the megafilter, or null if the plan can't use it. */
async function countNewPools24h(dexId: string, now: number): Promise<number | null> {
  const pools: CgPool[] = [];
  for (let page = 1; page <= 3; page++) {
    let r: { data: CgPool[] };
    try {
      r = await cgFetch<{ data: CgPool[] }>(
        `/onchain/pools/megafilter?networks=solana&dexes=${encodeURIComponent(dexId)}&sort=pool_created_at_desc&pool_created_hour_max=24&page=${page}`,
      );
    } catch {
      return page === 1 ? null : estimateRate(pools, now);
    }
    pools.push(...r.data);
    // A short page means we have every pool from the last 24 hours: an exact count.
    if (r.data.length < PAGE) return pools.length;
  }
  // Three full pages: more than 60 launches a day, so extrapolate from the window they cover.
  return Math.max(pools.length, estimateRate(pools, now));
}

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

// Compare each newly written score with that launchpad's previous snapshot and
// record an alert for every watcher whose threshold was crossed.
async function recordAlerts(db: Admin, written: { launchpad_id: string; score: number }[], slotStart: string) {
  if (!written.length) return 0;
  const ids = written.map((w) => w.launchpad_id);
  const { data: watches, error: wErr } = await db
    .from("watchlists")
    .select("wallet, launchpad_id, alert_above, alert_below")
    .in("launchpad_id", ids)
    .or("alert_above.not.is.null,alert_below.not.is.null");
  if (wErr) throw new Error(wErr.message);
  if (!watches?.length) return 0;
  const prev = new Map<string, number>();
  for (const id of ids) {
    const { data } = await db
      .from("snapshots")
      .select("score")
      .eq("launchpad_id", id)
      .lt("captured_at", slotStart)
      .order("captured_at", { ascending: false })
      .limit(1);
    const row = data?.[0];
    if (row) prev.set(id, row.score);
  }
  const next = new Map(written.map((w) => [w.launchpad_id, w.score]));
  const inserts = watches.flatMap((w) => {
    const score = next.get(w.launchpad_id);
    if (score == null) return [];
    return thresholdCrossings(prev.get(w.launchpad_id), score, w.alert_above, w.alert_below).map((direction) => ({
      wallet: w.wallet,
      launchpad_id: w.launchpad_id,
      direction,
      score,
    }));
  });
  if (inserts.length) {
    const { error } = await db.from("alerts").insert(inserts);
    if (error) throw new Error(error.message);
  }
  return inserts.length;
}
