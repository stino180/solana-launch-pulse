import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { meQuery, watchlistQuery } from "@/lib/wallet-queries";
import { setStar } from "@/lib/wallet.functions";

export function useWatchlist() {
  const { data: me } = useQuery(meQuery);
  const { data } = useQuery({ ...watchlistQuery, enabled: !!me?.wallet });
  return { signedIn: !!me?.wallet, items: me?.wallet ? (data ?? []) : [] };
}

export function StarButton({ launchpadId, name }: { launchpadId: string; name: string }) {
  const qc = useQueryClient();
  const { signedIn, items } = useWatchlist();
  const starFn = useServerFn(setStar);
  const starred = items.some((i) => i.launchpadId === launchpadId);
  const m = useMutation({
    mutationFn: (next: boolean) => starFn({ data: { launchpadId, starred: next } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
  });
  if (!signedIn) return null;
  return (
    <button
      type="button"
      aria-pressed={starred}
      aria-label={starred ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        m.mutate(!starred);
      }}
      className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      <Star className={`size-4 ${starred ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}
