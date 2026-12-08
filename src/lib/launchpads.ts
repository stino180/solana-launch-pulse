export type LaunchpadInfo = {
  id: string;
  name: string;
  dexId: string;
  tokenCgId: string | null;
  tokenSymbol: string | null;
  /** DefiLlama fees/revenue slug; null → neutral revenue sub-score. */
  llamaSlug: string | null;
  /** Where tokens go when they leave the bonding curve ("graduate"); empty → not measured. */
  gradDexIds: string[];
  /** The vanity ending of this launchpad's token mints, used to tell its graduates apart. */
  mintSuffix: string | null;
};

// Mirrors the rows seeded in the launchpads table.
export const LAUNCHPADS: LaunchpadInfo[] = [
  { id: "pumpfun", name: "Pump.fun", dexId: "pump-fun", tokenCgId: "pump-fun", tokenSymbol: "PUMP", llamaSlug: "pump.fun", gradDexIds: ["pumpswap"], mintSuffix: "pump" },
  { id: "letsbonk", name: "LetsBonk", dexId: "raydium-launchlab", tokenCgId: "bonk", tokenSymbol: "BONK", llamaSlug: "letsbonk.fun", gradDexIds: ["raydium"], mintSuffix: "bonk" },
  { id: "meteora-dbc", name: "Meteora DBC", dexId: "meteora-dbc", tokenCgId: "meteora", tokenSymbol: "MET", llamaSlug: "meteora-dynamic-bonding-curve", gradDexIds: [], mintSuffix: null },
  { id: "moonshot", name: "Moonshot", dexId: "moonshot", tokenCgId: null, tokenSymbol: null, llamaSlug: "moonshot-create", gradDexIds: [], mintSuffix: null },
];

export const PERIODS = ["24h", "7d", "30d"] as const;
export type Period = (typeof PERIODS)[number];
export const periodDays = (p: Period) => (p === "24h" ? 1 : p === "7d" ? 7 : 30);
