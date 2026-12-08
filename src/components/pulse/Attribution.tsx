export function Attribution() {
  return (
    <p className="mt-2 text-right text-[11px] text-muted-foreground">
      Data by{" "}
      <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
        CoinGecko API
      </a>
    </p>
  );
}

export function MockNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="rounded-md border border-band-steady/40 bg-band-steady/10 px-3 py-2 text-xs text-band-steady">
      Sample data — live numbers appear after the first 15-minute snapshot runs.
    </div>
  );
}
