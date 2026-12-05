// Pure wallet sign-in rules: message format, nonce validity and signature checks.
import nacl from "tweetnacl";
import bs58 from "bs58";

export const NONCE_TTL_MS = 5 * 60 * 1000;

export function signInMessage(nonce: string): string {
  return `Sign in to Launchpad Pulse: ${nonce}`;
}

export type NonceRow = { expires_at: string; used_at: string | null };
export type NonceStatus = "ok" | "missing" | "used" | "expired";

/** A nonce is usable once, and only before it expires. */
export function nonceStatus(row: NonceRow | null | undefined, nowMs: number): NonceStatus {
  if (!row) return "missing";
  if (row.used_at) return "used";
  if (Date.parse(row.expires_at) <= nowMs) return "expired";
  return "ok";
}

export function verifyWalletSignature(wallet: string, nonce: string, signatureB58: string): boolean {
  try {
    const pubkey = bs58.decode(wallet);
    const sig = bs58.decode(signatureB58);
    if (pubkey.length !== 32 || sig.length !== 64) return false;
    return nacl.sign.detached.verify(Uint8Array.from(new TextEncoder().encode(signInMessage(nonce))), Uint8Array.from(sig), Uint8Array.from(pubkey));
  } catch {
    return false;
  }
}

export function shortAddress(wallet: string): string {
  return wallet.length > 10 ? `${wallet.slice(0, 4)}…${wallet.slice(-4)}` : wallet;
}
