import { bandFor } from "./score";

export function verdict(market: number, leader: { name: string; score: number } | undefined): string {
  const band = bandFor(market);
  const lead = leader ? ` ${leader.name} leads at ${leader.score}.` : "";
  switch (band) {
    case "Mania":
      return `Full mania — launches and volume are running hot.${lead}`;
    case "Busy":
      return `Busy market — plenty of launches and healthy volume.${lead}`;
    case "Steady":
      return `Steady — activity is normal, nothing overheated.${lead}`;
    case "Cooling":
      return `Cooling off — fewer launches and thinner volume.${lead}`;
    default:
      return `Dead quiet — launchpads are barely moving.${lead}`;
  }
}
