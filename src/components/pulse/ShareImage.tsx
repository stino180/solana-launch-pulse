import { useState } from "react";
import { bandFor, type Band } from "@/lib/score";

// The image is always printed as the day edition, so it reads the same wherever it is posted.
const INK = "#2b2620";
const PAPER = "#f5f1e8";
const MUTED = "#6b6459";
const EMPTY = "#e4ddd0";
const BAND: Record<Band, string> = {
  Dead: "#b0302a",
  Cooling: "#b67a2c",
  Steady: "#3f6a96",
  Busy: "#2f7a4f",
  Mania: "#a02d6b",
};

type Row = { name: string; score: number };

function draw(market: number, headline: string, rows: Row[], stamp: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const c = canvas.getContext("2d")!;
  c.fillStyle = PAPER;
  c.fillRect(0, 0, 1200, 630);

  c.fillStyle = INK;
  c.font = "600 34px 'Source Serif 4', Georgia, serif";
  c.fillText("Launchpad Pulse", 64, 84);
  c.font = "400 22px 'Public Sans', system-ui, sans-serif";
  c.fillStyle = MUTED;
  c.fillText(`Solana launchpad market · ${stamp}`, 64, 118);
  c.fillStyle = INK;
  c.fillRect(64, 138, 1072, 2);

  // Headline, wrapped to two lines.
  c.font = "600 40px 'Source Serif 4', Georgia, serif";
  const words = headline.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (c.measureText(next).width > 1072 && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => c.fillText(l, 64, 200 + i * 50));

  // Market battery.
  const band = bandFor(market);
  const bx = 64, by = 300, bw = 760, bh = 96;
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.strokeRect(bx, by, bw, bh);
  c.fillStyle = INK;
  c.fillRect(bx + bw + 4, by + 30, 12, 36);
  const seg = (bw - 8 - 9 * 6) / 10;
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i < Math.round(market / 10) ? BAND[band] : EMPTY;
    c.fillRect(bx + 4 + i * (seg + 6), by + 4, seg, bh - 8);
  }
  c.fillStyle = INK;
  c.font = "500 96px 'IBM Plex Mono', monospace";
  c.fillText(String(market), 870, by + 82);
  c.fillStyle = BAND[band];
  c.font = "600 30px 'Public Sans', system-ui, sans-serif";
  c.fillText(band, 1010, by + 82);

  // Launchpads.
  c.font = "500 26px 'Public Sans', system-ui, sans-serif";
  rows.slice(0, 4).forEach((r, i) => {
    const x = 64 + i * 270;
    c.fillStyle = INK;
    c.fillText(r.name, x, 470);
    c.font = "500 40px 'IBM Plex Mono', monospace";
    c.fillText(String(r.score), x, 520);
    c.font = "500 22px 'Public Sans', system-ui, sans-serif";
    c.fillStyle = BAND[bandFor(r.score)];
    c.fillText(bandFor(r.score), x + 64, 518);
    c.font = "500 26px 'Public Sans', system-ui, sans-serif";
  });

  c.fillStyle = MUTED;
  c.font = "400 18px 'Public Sans', system-ui, sans-serif";
  c.fillText("Data: CoinGecko onchain API · launchpad-pulse", 64, 590);
  return canvas;
}

/** Builds a 1200×630 card of the current readings and shares it (or downloads it). */
export function ShareImage({ market, headline, rows }: { market: number; headline: string; rows: Row[] }) {
  const [status, setStatus] = useState<string | null>(null);
  const share = async () => {
    await document.fonts?.ready;
    const stamp = `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;
    const canvas = draw(market, headline, rows, stamp);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return setStatus("Couldn't make the image.");
    const file = new File([blob], "launchpad-pulse.png", { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Launchpad Pulse", text: headline });
        return setStatus(null);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "launchpad-pulse.png";
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Image saved.");
  };
  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        onClick={share}
        className="border border-foreground px-3 py-1.5 text-sm font-medium hover:bg-foreground hover:text-background"
      >
        Share image
      </button>
      {status && (
        <span role="status" className="text-xs text-muted-foreground">
          {status}
        </span>
      )}
    </span>
  );
}
