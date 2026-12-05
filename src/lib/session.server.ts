import { useSession } from "@tanstack/react-start/server";

export type WalletSession = { wallet?: string };

export function getSessionConfig() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "lp-pulse-session",
    maxAge: 60 * 60 * 24 * 30,
    cookie: { sameSite: "none" as const, secure: true, httpOnly: true, path: "/" },
  };
}

export async function currentWallet(): Promise<string | null> {
  const session = await useSession<WalletSession>(getSessionConfig());
  return session.data.wallet ?? null;
}

export async function requireWallet(): Promise<string> {
  const w = await currentWallet();
  if (!w) throw new Error("Not signed in");
  return w;
}
