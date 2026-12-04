import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { runSnapshot } from "@/lib/snapshot.server";

export const Route = createFileRoute("/api/public/snapshot")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        try {
          return Response.json({ ok: true, ...(await runSnapshot()) });
        } catch (e) {
          console.error("snapshot failed", e);
          return Response.json({ ok: false }, { status: 500 });
        }
      },
    },
  },
});
