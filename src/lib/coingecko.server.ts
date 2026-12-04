// The "cg-proxy": the only place that talks to CoinGecko. Reads COINGECKO_API_KEY on the server.
const DEMO = "https://api.coingecko.com/api/v3";
const PRO = "https://pro-api.coingecko.com/api/v3";

export async function cgFetch<T = unknown>(path: string): Promise<T> {
  const key = process.env["COINGECKO_API_KEY"];
  if (!key) throw new Error("COINGECKO_API_KEY is not set");
  const pro = process.env["COINGECKO_PLAN"] === "pro";
  const url = (pro ? PRO : DEMO) + path;
  const res = await fetch(url, {
    headers: { accept: "application/json", [pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key"]: key },
  });
  if (!res.ok) {
    console.error("CoinGecko error", res.status, path, await res.text().catch(() => ""));
    throw new Error(`CoinGecko request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export type CgPool = {
  id: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string | null;
    fdv_usd: string | null;
    volume_usd?: { h24?: string | null };
  };
  relationships?: { dex?: { data?: { id?: string } } };
};
