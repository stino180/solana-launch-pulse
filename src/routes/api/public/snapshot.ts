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
          return Response.json({ ok: false, error: reason.slice(0, 300) }, { status: 500 });
        }
      },
    },
  },
});
