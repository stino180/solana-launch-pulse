import { queryOptions } from "@tanstack/react-query";
import { getAlerts, getMe, getWatchlist } from "./wallet.functions";

export const meQuery = queryOptions({ queryKey: ["me"], queryFn: () => getMe(), staleTime: 60_000 });
export const watchlistQuery = queryOptions({ queryKey: ["watchlist"], queryFn: () => getWatchlist() });
export const alertsQuery = queryOptions({ queryKey: ["alerts"], queryFn: () => getAlerts(), refetchInterval: 60_000 });
export const WALLET_KEYS = [["me"], ["watchlist"], ["alerts"]] as const;
