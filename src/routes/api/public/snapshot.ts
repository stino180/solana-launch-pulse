import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { runSnapshot } from "@/lib/snapshot.server";

export const Route = createFileRoute("/api/public/snapshot")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) {
          const externalSecret = process.env["EXTERNAL_CRON_SECRET"]?.trim();
          const match = /^Bearer\s+([^\s,]+)$/.exec((request.headers.get("authorization") ?? "").trim());
          const token = match?.[1];
          if (!externalSecret || !token) return authFailure;

          // Hash both values to fixed-length digests before the timing-safe comparison.
          const { createHash, timingSafeEqual } = await import("node:crypto");
          const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();
          if (!timingSafeEqual(digest(token), digest(externalSecret))) return authFailure;
        }
        try {
          return Response.json({ ok: true, ...(await runSnapshot()) });
        } catch (e) {
          console.error("snapshot failed", e);
          // Only a verified cron caller gets here, so the reason is safe to return and saves digging through logs.
          const reason = e instanceof Error ? e.message : String(e);
          return Response.json({ ok: false, error: reason.slice(0, 300), dbKey: describeKey(process.env["SUPABASE_SERVICE_ROLE_KEY"]) }, { status: 500 });
        }
      },
    },
  },
});

// Which kind of database key is loaded (never the key itself), to diagnose permission errors.
function describeKey(key: string | undefined): string {
  if (!key) return "missing";
  const k = key.trim();
  if (k !== key) return "has surrounding whitespace";
  if (k.startsWith("sb_secret_")) return "secret key (sb_secret_)";
  if (k.startsWith("sb_publishable_")) return "publishable key (wrong: needs the secret key)";
  const payload = k.split(".")[1];
  if (payload) {
    try {
      const role = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).role;
      return `legacy JWT key, role ${role}`;
    } catch {
      /* not a JWT */
    }
  }
  return "unrecognized key format";
}
