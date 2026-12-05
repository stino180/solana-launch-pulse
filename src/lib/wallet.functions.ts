import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader, setResponseStatus, updateSession, clearSession } from "@tanstack/react-start/server";
import { z } from "zod";
import { NONCE_TTL_MS, nonceStatus, signInMessage, verifyWalletSignature } from "./wallet-auth";
import { currentWallet, getSessionConfig, requireWallet } from "./session.server";
import { LAUNCHPADS } from "./launchpads";

const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;
const lpId = z.string().refine((id) => LAUNCHPADS.some((l) => l.id === id), "Unknown launchpad");
const threshold = z.number().int().min(0).max(100).nullable();

export const requestNonce = createServerFn({ method: "POST" }).handler(async () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const nonce = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const db = await admin();
  const { error } = await db
    .from("auth_nonces")
    .insert({ nonce, expires_at: new Date(Date.now() + NONCE_TTL_MS).toISOString() });
  if (error) throw new Error("Couldn't start sign-in");
  return { nonce, message: signInMessage(nonce) };
});

export const signInWithWallet = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ wallet: z.string().min(32).max(44), nonce: z.string().regex(/^[0-9a-f]{32}$/), signature: z.string().min(64).max(100) }).parse(d),
  )
  .handler(async ({ data }) => {
    const db = await admin();
    const { data: row } = await db.from("auth_nonces").select("expires_at, used_at").eq("nonce", data.nonce).maybeSingle();
    const status = nonceStatus(row, Date.now());
    if (status !== "ok") {
      setResponseStatus(401);
      return { ok: false as const, reason: status };
    }
    if (!verifyWalletSignature(data.wallet, data.nonce, data.signature)) {
      setResponseStatus(401);
      return { ok: false as const, reason: "bad-signature" };
    }
    // Atomic single use: only one request can flip used_at from null.
    const { data: taken } = await db
      .from("auth_nonces")
      .update({ used_at: new Date().toISOString() })
      .eq("nonce", data.nonce)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("nonce");
    if (!taken?.length) {
      setResponseStatus(401);
      return { ok: false as const, reason: "used" };
    }
    await updateSession(getSessionConfig(), { wallet: data.wallet });
    return { ok: true as const, wallet: data.wallet };
  });

export const signOutWallet = createServerFn({ method: "POST" }).handler(async () => {
  await clearSession(getSessionConfig());
  return { ok: true };
});

export const getMe = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  return { wallet: await currentWallet() };
});

export const getWatchlist = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const wallet = await currentWallet();
  if (!wallet) return [];
  const db = await admin();
  const { data } = await db.from("watchlists").select("launchpad_id, alert_above, alert_below").eq("wallet", wallet);
  return (data ?? []).map((r) => ({ launchpadId: r.launchpad_id, alertAbove: r.alert_above, alertBelow: r.alert_below }));
});

export const setStar = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ launchpadId: lpId, starred: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    const wallet = await requireWallet();
    const db = await admin();
    const q = data.starred
      ? db.from("watchlists").upsert({ wallet, launchpad_id: data.launchpadId }, { onConflict: "wallet,launchpad_id", ignoreDuplicates: true })
      : db.from("watchlists").delete().eq("wallet", wallet).eq("launchpad_id", data.launchpadId);
    const { error } = await q;
    if (error) throw new Error("Couldn't update watchlist");
    return { ok: true };
  });

export const setAlertThresholds = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ launchpadId: lpId, above: threshold, below: threshold }).parse(d))
  .handler(async ({ data }) => {
    const wallet = await requireWallet();
    const db = await admin();
    const { error } = await db.from("watchlists").upsert(
      { wallet, launchpad_id: data.launchpadId, alert_above: data.above, alert_below: data.below },
      { onConflict: "wallet,launchpad_id" },
    );
    if (error) throw new Error("Couldn't save alerts");
    return { ok: true };
  });

export const getAlerts = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const wallet = await currentWallet();
  if (!wallet) return { unread: 0, items: [] };
  const db = await admin();
  const { data } = await db
    .from("alerts")
    .select("id, launchpad_id, direction, score, read_at, created_at")
    .eq("wallet", wallet)
    .order("created_at", { ascending: false })
    .limit(20);
  const { count } = await db.from("alerts").select("id", { count: "exact", head: true }).eq("wallet", wallet).is("read_at", null);
  return {
    unread: count ?? 0,
    items: (data ?? []).map((a) => ({ id: a.id, launchpadId: a.launchpad_id, direction: a.direction, score: a.score, read: !!a.read_at, createdAt: a.created_at })),
  };
});

export const markAlertsRead = createServerFn({ method: "POST" }).handler(async () => {
  const wallet = await requireWallet();
  const db = await admin();
  await db.from("alerts").update({ read_at: new Date().toISOString() }).eq("wallet", wallet).is("read_at", null);
  return { ok: true };
});
