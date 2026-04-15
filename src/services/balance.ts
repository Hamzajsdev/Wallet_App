import { formatEther, getAddress, JsonRpcProvider } from 'ethers';

export const fetchEthBalance = async (address: string, rpcUrl: string) => {
  const provider = new JsonRpcProvider(rpcUrl);
  const checksumAddress = getAddress(address);
  const balanceInWei = await provider.getBalance(checksumAddress);
  return formatEther(balanceInWei);
};
