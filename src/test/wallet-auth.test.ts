import { describe, expect, it } from "vitest";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { NONCE_TTL_MS, nonceStatus, signInMessage, verifyWalletSignature } from "@/lib/wallet-auth";

const now = Date.parse("2026-12-05T12:00:00Z");
const fresh = { expires_at: new Date(now + NONCE_TTL_MS).toISOString(), used_at: null };

describe("nonces", () => {
  it("accepts an unused nonce within 5 minutes", () => {
    expect(nonceStatus(fresh, now + NONCE_TTL_MS - 1)).toBe("ok");
  });
  it("rejects a nonce after 5 minutes", () => {
    expect(nonceStatus(fresh, now + NONCE_TTL_MS)).toBe("expired");
  });
  it("rejects a nonce that was already used", () => {
    expect(nonceStatus({ ...fresh, used_at: new Date(now).toISOString() }, now)).toBe("used");
  });
  it("rejects an unknown nonce", () => {
    expect(nonceStatus(null, now)).toBe("missing");
  });
});

describe("signature", () => {
  const kp = nacl.sign.keyPair();
  const wallet = bs58.encode(kp.publicKey);
  const sign = (nonce: string) => bs58.encode(nacl.sign.detached(Uint8Array.from(new TextEncoder().encode(signInMessage(nonce))), kp.secretKey));
  it("verifies the signed sign-in message", () => {
    expect(verifyWalletSignature(wallet, "abc", sign("abc"))).toBe(true);
  });
  it("rejects a signature for a different nonce", () => {
    expect(verifyWalletSignature(wallet, "abc", sign("xyz"))).toBe(false);
  });
});
