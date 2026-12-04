import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { topQuery } from "@/lib/queries";
import { LAUNCHPADS } from "@/lib/launchpads";
import { minutes, usd } from "@/lib/format";
import { Attribution, MockNotice } from "@/components/pulse/Attribution";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/top")({
  loader: ({ context }) => context.queryClient.ensureQueryData(topQuery()),
  head: () => ({
    meta: [
      { title: "Top launches today — Launchpad Pulse" },
      { name: "description", content: "Solana tokens that reached $1M FDV fastest in the last 24 hours." },
      { property: "og:title", content: "Top launches today — Launchpad Pulse" },
      { property: "og:description", content: "Fastest tokens to $1M FDV today." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Top,
  errorComponent: () => <p className="text-muted-foreground">Couldn't load today's launches. Try refreshing.</p>,
  notFoundComponent: () => <p>Not found</p>,
});

function Top() {
  const { data } = useSuspenseQuery(topQuery());
  return (
    <div className="space-y-6">
      <MockNotice show={data.isMock} />
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Top launches today</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tokens launched in the last 24h, ranked by how fast they hit $1M FDV.</p>
      </div>
      <div>
        <Card className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Token</TableHead>
                <TableHead>Launchpad</TableHead>
                <TableHead className="text-right">Time to $1M</TableHead>
                <TableHead className="text-right">FDV</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.launches.map((l, i) => (
                <TableRow key={l.poolAddress}>
                  <TableCell className="font-mono text-muted-foreground">{i + 1}</TableCell>
                  <TableCell>
                    <div className="font-medium">{l.name}</div>
                    {l.symbol && <div className="font-mono text-xs text-muted-foreground">{l.symbol}</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{LAUNCHPADS.find((x) => x.id === l.launchpadId)?.name ?? l.launchpadId}</TableCell>
                  <TableCell className="text-right font-mono font-semibold text-primary">{minutes(l.minutesTo1m)}</TableCell>
                  <TableCell className="text-right font-mono">{usd(l.fdvUsd)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Attribution />
      </div>
    </div>
  );
}
