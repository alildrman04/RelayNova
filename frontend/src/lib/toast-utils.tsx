export const getEtherscanUrl = (hash: string, network: 'sepolia' | 'mainnet' = 'sepolia') => {
  const baseUrl = network === 'mainnet'
    ? 'https://etherscan.io'
    : 'https://sepolia.etherscan.io';
  return `${baseUrl}/tx/${hash}`;
};

export const createTxToastDescription = (message: string, hash?: string) => {
  if (!hash) {
    return message;
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">{message}</p>
      <a
        href={getEtherscanUrl(hash)}
        target="_blank"
        rel="noreferrer"
        className="text-primary hover:underline text-sm font-medium"
      >
        View on Etherscan →
      </a>
    </div>
  );
};
