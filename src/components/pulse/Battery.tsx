import { bandFor, type Band } from "@/lib/score";
import { cn } from "@/lib/utils";

export const BAND_BG: Record<Band, string> = {
  Dead: "bg-band-dead",
  Cooling: "bg-band-cooling",
  Steady: "bg-band-steady",
  Busy: "bg-band-busy",
  Mania: "bg-band-mania",
};
export const BAND_TEXT: Record<Band, string> = {
  Dead: "text-band-dead",
  Cooling: "text-band-cooling",
  Steady: "text-band-steady",
  Busy: "text-band-busy",
  Mania: "text-band-mania",
};

export function Battery({ score, size = "md" }: { score: number; size?: "sm" | "md" | "lg" }) {
  const band = bandFor(score);
  const filled = Math.round(score / 10);
  const h = size === "lg" ? "h-20 sm:h-24" : size === "md" ? "h-10" : "h-6";
  return (
    <div className="flex items-center gap-3" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={`Health ${score} of 100, ${band}`}>
      <div className="flex min-w-0 flex-1 items-center">
        <div className={cn("grid flex-1 grid-cols-10 gap-1 rounded-lg border-2 border-border p-1", h)}>
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className={cn("rounded-sm transition-colors", i < filled ? BAND_BG[band] : "bg-muted")}
            />
          ))}
        </div>
        <div className={cn("w-1.5 rounded-r bg-border", size === "lg" ? "h-8" : size === "md" ? "h-4" : "h-2.5")} />
      </div>
      <div className="shrink-0 text-right">
        <div className={cn("font-mono font-bold leading-none tabular-nums", size === "lg" ? "text-5xl sm:text-6xl" : size === "md" ? "text-2xl" : "text-base")}>
          {score}
        </div>
        <div className={cn("mt-1 text-xs font-semibold uppercase tracking-widest", BAND_TEXT[band])}>{band}</div>
      </div>
    </div>
  );
}

export function CalibrationBadge({ days }: { days: number }) {
  if (days >= 7) return null;
  const progress = Math.max(0, Math.min(7, days));
  return (
    <span className="inline-flex rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
      Calibrating baseline: {progress}/7 days
    </span>
  );
}

export function BandLegend() {
  const bands: [Band, string][] = [["Dead", "0–19"], ["Cooling", "20–39"], ["Steady", "40–59"], ["Busy", "60–79"], ["Mania", "80–100"]];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {bands.map(([b, r]) => (
        <span key={b} className="inline-flex items-center gap-1.5">
          <span className={cn("size-2 rounded-full", BAND_BG[b])} />
          {b} <span className="font-mono">{r}</span>
        </span>
      ))}
    </div>
  );
}
