import { connectorsForWallets } from '@rainbow-me/rainbowkit';
import { injectedWallet } from '@rainbow-me/rainbowkit/wallets';
import { createConfig, http } from 'wagmi';
import { polygonAmoy, sepolia } from 'wagmi/chains';

/** Amoy by default; NEXT_PUBLIC_CHAIN_ID=11155111 switches to the Sepolia fallback. */
export const activeChain =
  Number(process.env.NEXT_PUBLIC_CHAIN_ID) === sepolia.id ? sepolia : polygonAmoy;

const rpcUrl =
  process.env.NEXT_PUBLIC_RPC_URL ||
  (activeChain.id === sepolia.id
    ? 'https://ethereum-sepolia-rpc.publicnode.com'
    : 'https://polygon-amoy-bor-rpc.publicnode.com');

// Browser-extension wallets only (MetaMask and similar), so no WalletConnect account is needed.
// The projectId is required by the type but unused by injected wallets.
const connectors = connectorsForWallets(
  [{ groupName: 'Browser wallet', wallets: [injectedWallet] }],
  { appName: 'SETU Chain', projectId: 'setu-chain' },
);

export const wagmiConfig = createConfig({
  chains: [activeChain],
  connectors,
  transports: { [polygonAmoy.id]: http(rpcUrl), [sepolia.id]: http(rpcUrl) },
  ssr: true,
});
