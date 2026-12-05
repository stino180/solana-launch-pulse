import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { setAlertThresholds } from "@/lib/wallet.functions";
import { useWatchlist } from "./StarButton";

const parse = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.min(100, Math.round(Number(v)))));

export function AlertSettings({ launchpadId }: { launchpadId: string }) {
  const qc = useQueryClient();
  const { signedIn, items } = useWatchlist();
  const row = items.find((i) => i.launchpadId === launchpadId);
  const [above, setAbove] = useState("");
  const [below, setBelow] = useState("");
  useEffect(() => {
    setAbove(row?.alertAbove != null ? String(row.alertAbove) : "");
    setBelow(row?.alertBelow != null ? String(row.alertBelow) : "");
  }, [row?.alertAbove, row?.alertBelow]);
  const saveFn = useServerFn(setAlertThresholds);
  const save = useMutation({
    mutationFn: () => saveFn({ data: { launchpadId, above: parse(above), below: parse(below) } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["watchlist"] });
      toast.success("Alerts saved");
    },
    onError: () => toast.error("Couldn't save alerts"),
  });

  if (!signedIn) {
    return (
      <Card className="p-5 text-sm text-muted-foreground">Connect your wallet to get alerts when this battery crosses a level.</Card>
    );
  }
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Battery alerts</h2>
      <form
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="alert-above">Notify me when the battery goes above</Label>
          <Input id="alert-above" type="number" min={0} max={100} placeholder="e.g. 80" value={above} onChange={(e) => setAbove(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="alert-below">Notify me when it goes below</Label>
          <Input id="alert-below" type="number" min={0} max={100} placeholder="e.g. 20" value={below} onChange={(e) => setBelow(e.target.value)} />
        </div>
        <Button type="submit" disabled={save.isPending}>Save alerts</Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">Leave a field empty to turn it off. Alerts fire only when the level is crossed. Saving also adds this launchpad to your watchlist.</p>
    </Card>
  );
}
