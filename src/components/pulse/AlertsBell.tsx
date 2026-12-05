import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { alertsQuery, meQuery } from "@/lib/wallet-queries";
import { markAlertsRead } from "@/lib/wallet.functions";
import { LAUNCHPADS } from "@/lib/launchpads";

export function AlertsBell() {
  const qc = useQueryClient();
  const { data: me } = useQuery(meQuery);
  const { data } = useQuery({ ...alertsQuery, enabled: !!me?.wallet });
  const markFn = useServerFn(markAlertsRead);
  const mark = useMutation({ mutationFn: () => markFn(), onSuccess: () => qc.invalidateQueries({ queryKey: ["alerts"] }) });
  if (!me?.wallet) return null;
  const unread = data?.unread ?? 0;

  return (
    <Popover onOpenChange={(open) => { if (!open && unread > 0) mark.mutate(); }}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative shrink-0" aria-label={`Alerts${unread ? ` (${unread} unread)` : ""}`}>
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 font-mono text-[10px] font-bold text-primary-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-4 py-2.5 text-sm font-semibold">Alerts</div>
        {data?.items.length ? (
          <ul className="max-h-80 divide-y divide-border overflow-y-auto">
            {data.items.map((a) => (
              <li key={a.id} className={`px-4 py-2.5 text-sm ${a.read ? "text-muted-foreground" : ""}`}>
                <Link to="/lp/$id" params={{ id: a.launchpadId }} className="hover:underline">
                  {LAUNCHPADS.find((l) => l.id === a.launchpadId)?.name ?? a.launchpadId}
                </Link>{" "}
                went {a.direction} your threshold: <span className="font-mono font-semibold">{a.score}</span>
                <div className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">No alerts yet. Set thresholds on a launchpad's page.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
