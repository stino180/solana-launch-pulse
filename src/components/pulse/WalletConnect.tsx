// Browser-only: loaded lazily behind <ClientOnly> from the header.
import { useEffect, useMemo, useRef, useState } from "react";
import { ConnectionProvider, WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import bs58 from "bs58";
import { toast } from "sonner";
import { ChevronDown, LogOut, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { meQuery, WALLET_KEYS } from "@/lib/wallet-queries";
import { requestNonce, signInWithWallet, signOutWallet } from "@/lib/wallet.functions";
import { shortAddress } from "@/lib/wallet-auth";

export default function WalletConnect() {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint="https://api.mainnet-beta.solana.com">
      <WalletProvider wallets={wallets} autoConnect={false} onError={() => {}}>
        <Inner />
      </WalletProvider>
    </ConnectionProvider>
  );
}

function Inner() {
  const qc = useQueryClient();
  const { data: me } = useQuery(meQuery);
  const { wallets, wallet, select, connect, connected, connecting, publicKey, signMessage, disconnect } = useWallet();
  const [pending, setPending] = useState(false);
  const signing = useRef(false);
  const nonceFn = useServerFn(requestNonce);
  const signInFn = useServerFn(signInWithWallet);
  const signOutFn = useServerFn(signOutWallet);

  const refresh = () => Promise.all(WALLET_KEYS.map((k) => qc.invalidateQueries({ queryKey: [...k] })));
  const fail = (msg: string) => {
    setPending(false);
    signing.current = false;
    toast.error(msg);
  };

  useEffect(() => {
    if (pending && wallet && !connected && !connecting) connect().catch(() => fail("Wallet connection was cancelled."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, wallet, connected, connecting]);

  useEffect(() => {
    if (!pending || !connected || !publicKey || signing.current) return;
    if (!signMessage) return fail("This wallet can't sign messages.");
    signing.current = true;
    (async () => {
      try {
        const { nonce, message } = await nonceFn();
        const sig = await signMessage(new TextEncoder().encode(message));
        const res = await signInFn({ data: { wallet: publicKey.toBase58(), nonce, signature: bs58.encode(sig) } });
        if (!res.ok) return fail("Sign-in failed. Please try again.");
        await refresh();
        setPending(false);
        signing.current = false;
        toast.success("Wallet connected");
      } catch {
        disconnect().catch(() => {});
        fail("Sign-in was cancelled.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, connected, publicKey]);

  const choose = (name: WalletName) => {
    const w = wallets.find((x) => x.adapter.name === name);
    if (w && w.readyState !== WalletReadyState.Installed && w.readyState !== WalletReadyState.Loadable) {
      window.open(w.adapter.url, "_blank", "noopener");
      return;
    }
    select(name);
    setPending(true);
  };

  const signOut = async () => {
    await signOutFn();
    await disconnect().catch(() => {});
    await refresh();
  };

  if (me?.wallet) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="font-mono">
            {shortAddress(me.wallet)} <ChevronDown className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="font-mono text-xs">{shortAddress(me.wallet)}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={signOut}>
            <LogOut className="size-4" /> Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" disabled={pending} className="text-muted-foreground hover:text-foreground">
          <Wallet className="size-4" />
          <span className="hidden sm:inline">{pending ? "Check your wallet…" : "Sign in with wallet"}</span>
          <span className="sm:hidden">{pending ? "…" : "Sign in"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Sign in with a signed message</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {wallets.map((w) => (
          <DropdownMenuItem key={w.adapter.name} onSelect={() => choose(w.adapter.name)}>
            <img src={w.adapter.icon} alt="" className="size-4" />
            {w.adapter.name}
            {w.readyState !== WalletReadyState.Installed && (
              <span className="ml-auto text-xs text-muted-foreground">Install</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
