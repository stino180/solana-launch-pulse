import { queryOptions } from "@tanstack/react-query";
import { getPulse, getRevenue, getTokenPrices, getTopLaunches } from "./pulse.functions";
import type { Period } from "./launchpads";

export const pulseQuery = (period: Period) =>
  queryOptions({ queryKey: ["pulse", period], queryFn: () => getPulse({ data: { period } }), staleTime: 60_000 });
export const pricesQuery = (tokenCgId: string, days: number) =>
  queryOptions({
    queryKey: ["prices", tokenCgId, days],
    queryFn: () => getTokenPrices({ data: { tokenCgId, days } }),
    staleTime: 5 * 60_000,
  });
export const revenueQuery = (id: string) =>
  queryOptions({ queryKey: ["revenue", id], queryFn: () => getRevenue({ data: { id } }), staleTime: 10 * 60_000 });
export const topQuery = () =>
  queryOptions({ queryKey: ["top"], queryFn: () => getTopLaunches(), staleTime: 60_000 });
