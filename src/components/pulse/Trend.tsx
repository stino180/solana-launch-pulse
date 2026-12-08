import { cn } from "@/lib/utils";

function Change({ value, label }: { value: number | null; label: string }) {
  if (value === null) {
    return (
      <span className="text-muted-foreground">
        – <span className="font-sans">{label}</span>
      </span>
    );
  }
  const arrow = value > 0 ? "▲" : value < 0 ? "▼" : "▸";
  const tone = value > 0 ? "text-band-busy" : value < 0 ? "text-band-dead" : "text-muted-foreground";
  return (
    <span className={tone} aria-label={`${value > 0 ? "up" : value < 0 ? "down" : "unchanged"} ${Math.abs(value)} points in ${label}`}>
      <span aria-hidden="true">
        {arrow}
        {Math.abs(value)} <span className="font-sans text-muted-foreground">{label}</span>
      </span>
    </span>
  );
}

/** How the score moved over the last hour and day: "▲3 1h  ▼5 24h". */
export function TrendArrows({ h1, h24, className }: { h1: number | null; h24: number | null; className?: string }) {
  return (
    <span className={cn("inline-flex gap-3 font-mono text-xs", className)}>
      <Change value={h1} label="1h" />
      <Change value={h24} label="24h" />
    </span>
  );
}
