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
  const h = size === "lg" ? "h-14 sm:h-16" : size === "md" ? "h-8" : "h-4";
  return (
    <div
      className={cn("flex items-center", size === "sm" ? "gap-2" : "gap-4")}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
      aria-label={`Health ${score} of 100, ${band}`}
    >
      <div className="flex min-w-0 flex-1 items-center">
        <div className={cn("grid flex-1 grid-cols-10 gap-[2px] border border-foreground p-[2px]", h)}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className={cn("transition-colors", i < filled ? BAND_BG[band] : "bg-muted")} />
          ))}
        </div>
        <div className={cn("w-1 bg-foreground", size === "lg" ? "h-6" : size === "md" ? "h-3" : "h-2")} />
      </div>
      <div className={cn("shrink-0", size === "sm" ? "flex w-24 items-baseline gap-1.5" : "text-right")}>
        <div
          className={cn(
            "font-mono leading-none",
            size === "lg" ? "text-5xl font-medium sm:text-6xl" : size === "md" ? "text-2xl font-medium" : "text-sm font-medium",
          )}
        >
          {score}
        </div>
        <div className={cn("font-medium", size === "sm" ? "text-xs" : "mt-1 text-sm", BAND_TEXT[band])}>{band}</div>
      </div>
    </div>
  );
}

export function CalibrationBadge({ days }: { days: number }) {
  if (days >= 7) return null;
  const progress = Math.max(0, Math.min(7, days));
  return (
    <p className="text-xs text-muted-foreground">
      Scores still calibrating: {progress} of 7 days of history so far, so each launchpad is judged partly on fixed
      ranges until its own baseline fills in.
    </p>
  );
}

export function BandLegend() {
  const bands: [Band, string][] = [["Dead", "0–19"], ["Cooling", "20–39"], ["Steady", "40–59"], ["Busy", "60–79"], ["Mania", "80–100"]];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {bands.map(([b, r]) => (
        <span key={b} className="inline-flex items-center gap-1.5">
          <span className={cn("size-2.5", BAND_BG[b])} />
          {b} <span className="font-mono">{r}</span>
        </span>
      ))}
    </div>
  );
}
