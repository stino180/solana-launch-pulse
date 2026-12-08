// The "cg-proxy": the only place that talks to CoinGecko. Reads COINGECKO_API_KEY on the server.
const DEMO = "https://api.coingecko.com/api/v3";
const PRO = "https://pro-api.coingecko.com/api/v3";

type Plan = { base: string; header: string };
const PLANS: Record<"pro" | "demo", Plan> = {
  pro: { base: PRO, header: "x-cg-pro-api-key" },
  demo: { base: DEMO, header: "x-cg-demo-api-key" },
};
// Which plan last worked in this server instance, so later calls skip the wrong host.
let workingPlan: "pro" | "demo" | null = null;

async function request(plan: Plan, path: string, key: string) {
  return fetch(plan.base + path, { headers: { accept: "application/json", [plan.header]: key } });
}

export async function cgFetch<T = unknown>(path: string): Promise<T> {
  const key = process.env["COINGECKO_API_KEY"]?.trim();
  if (!key) throw new Error("COINGECKO_API_KEY is not set");
  // A paid key only works on the pro host and a demo key only on the demo host. Start with
  // COINGECKO_PLAN (or what worked last; pro by default, as hackathon keys are Analyst) and switch
  // once if CoinGecko rejects the key there.
  const first = workingPlan ?? (process.env["COINGECKO_PLAN"]?.trim() === "demo" ? "demo" : "pro");
  const second = first === "pro" ? "demo" : "pro";
  let res = await request(PLANS[first], path, key);
  if (res.status === 400 || res.status === 401) {
    const retry = await request(PLANS[second], path, key);
    if (retry.ok) {
      workingPlan = second;
      res = retry;
    }
  } else if (res.ok) {
    workingPlan = first;
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("CoinGecko error", res.status, path, body);
    throw new Error(`CoinGecko request failed (${res.status}) for ${path.split("?")[0]}: ${body.slice(0, 160)}`);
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
  relationships?: { dex?: { data?: { id?: string } }; base_token?: { data?: { id?: string } } };
};
