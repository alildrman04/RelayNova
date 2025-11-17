import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia } from 'wagmi/chains';

// Replace 'YOUR_PROJECT_ID' with your actual WalletConnect Project ID from https://cloud.walletconnect.com
export const config = getDefaultConfig({
  appName: 'Relay Nova',
  projectId: '2c5dd7f7c8e5b6b0c4d3f7e7e4c5b3f2', // Temporary demo ID - replace with yours
  chains: [sepolia],
  ssr: false,
});
