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

  // Network-wide newest pools (shared by all launchpads), used to estimate each launchpad's 24h
  // launch rate. 10 pages (200 pools) so smaller launchpads still appear in the sample.
  const newPools: CgPool[] = [];
  for (let page = 1; page <= NEW_POOL_PAGES; page++) {
    try {
      const r = await cgFetch<{ data: CgPool[] }>(`/onchain/networks/solana/new_pools?page=${page}`);
      newPools.push(...r.data);
      if (r.data.length < 20) break;
    } catch (e) {
      if (page === 1) throw e;
      break;
    }
  }
  const launchRate = sampleRate(newPools, now);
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
    // Launches/24h = this launchpad's share of the sample x the sample's overall launch rate.
    const mine = newPools.filter((p) => p.relationships?.dex?.data?.id === lp.dexId).length;
    const newPools24h = newPools.length ? Math.round((mine / newPools.length) * launchRate) : 0;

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
    // Graduation rate: graduations over launches within the same new-pools sample (stored in the
    // legacy pct_1m_fdv column). Bonding-curve pools can't reach $1M, so that metric read 0.
    const gradRate = lp.gradDexIds.length ? graduationRate(newPools, lp) : null;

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
      gradRate,
      tokenChange7d,
      revenue24hUsd: revenue.total24h,
    });
    rows.push({
      launchpad_id: lp.id,
      captured_at: slotStart,
      new_pools_24h: newPools24h,
      volume_24h_usd: volume24hUsd,
      pct_1m_fdv: gradRate ?? 0,
      token_change_7d: tokenChange7d,
      token_price_usd: m?.current_price ?? null,
      score_new_pools: s.newPools,
      score_volume: s.volume,
      score_1m_fdv: s.grad,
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

const NEW_POOL_PAGES = 10;

const dexOf = (p: CgPool) => p.relationships?.dex?.data?.id ?? "";
const mintOf = (p: CgPool) => (p.relationships?.base_token?.data?.id ?? "").replace(/^solana_/, "");

/**
 * % of a launchpad's launches that graduate: new pools on its graduation DEX (whose mint carries
 * its vanity ending, when it has one) over its new bonding-curve pools, both in one sample.
 */
export function graduationRate(
  pools: CgPool[],
  lp: { dexId: string; gradDexIds: string[]; mintSuffix: string | null },
): number {
  if (lp.gradDexIds.length === 0) return 0;
  const launches = pools.filter((p) => dexOf(p) === lp.dexId).length;
  if (launches === 0) return 0;
  const grads = pools.filter(
    (p) => lp.gradDexIds.includes(dexOf(p)) && (!lp.mintSuffix || mintOf(p).endsWith(lp.mintSuffix)),
  ).length;
  return Math.min(100, (grads / launches) * 100);
}

/** Pools created per 24h across the whole sample: its size over the time it spans. */
export function sampleRate(pools: CgPool[], now: number): number {
  const times = pools.map((p) => Date.parse(p.attributes.pool_created_at ?? "")).filter((t) => t > 0);
  if (times.length < 2) return times.length;
  const windowMs = Math.max(60_000, now - Math.min(...times));
  return Math.round((times.length / windowMs) * DAY);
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
