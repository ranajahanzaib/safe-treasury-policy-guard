"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import {
  WagmiProvider,
  createConfig,
  http,
  useAccount,
  useConnect,
  useDisconnect,
} from "wagmi";
import { foundry, sepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors";

const config = createConfig({
  chains: [sepolia, foundry],
  connectors: [injected()],
  transports: { [sepolia.id]: http(), [foundry.id]: http() },
  ssr: true,
});
export function Providers({ children }: { children: React.ReactNode }) {
  const [query] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={query}>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
export function WalletConnection() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, error, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  return (
    <div className="actions">
      {isConnected ? (
        <>
          <code>{address}</code>
          <button className="secondary" onClick={() => disconnect()}>
            Disconnect wallet
          </button>
        </>
      ) : (
        <button
          className="secondary"
          disabled={isPending}
          onClick={() => connect({ connector: connectors[0] })}
        >
          Connect wallet
        </button>
      )}
      {error && <span role="alert">{error.message}</span>}
    </div>
  );
}
