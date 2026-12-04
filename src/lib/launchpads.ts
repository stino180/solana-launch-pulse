export type LaunchpadInfo = {
  id: string;
  name: string;
  dexId: string;
  tokenCgId: string | null;
  tokenSymbol: string | null;
  /** DefiLlama fees/revenue slug; null → neutral revenue sub-score. */
  llamaSlug: string | null;
};

// Mirrors the rows seeded in the launchpads table.
export const LAUNCHPADS: LaunchpadInfo[] = [
  { id: "pumpfun", name: "Pump.fun", dexId: "pump-fun", tokenCgId: "pump-fun", tokenSymbol: "PUMP", llamaSlug: "pump.fun" },
  { id: "letsbonk", name: "LetsBonk", dexId: "raydium-launchlab", tokenCgId: "bonk", tokenSymbol: "BONK", llamaSlug: "letsbonk.fun" },
  { id: "meteora-dbc", name: "Meteora DBC", dexId: "meteora-dbc", tokenCgId: "meteora", tokenSymbol: "MET", llamaSlug: "meteora-dynamic-bonding-curve" },
  { id: "moonshot", name: "Moonshot", dexId: "moonshot", tokenCgId: null, tokenSymbol: null, llamaSlug: "moonshot-create" },
];

export const PERIODS = ["24h", "7d", "30d"] as const;
export type Period = (typeof PERIODS)[number];
export const periodDays = (p: Period) => (p === "24h" ? 1 : p === "7d" ? 7 : 30);
