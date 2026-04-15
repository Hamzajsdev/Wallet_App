import { getAddress, HDNodeWallet, Mnemonic, Wallet } from 'ethers';

export const ETH_DERIVATION_PATH = "m/44'/60'/0'/0/0";

export type DerivedWallet = {
  mnemonic: string;
  address: string;
};

const normalizeMnemonic = (mnemonic: string) =>
  mnemonic
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .join(' ');

export const isValidImportMnemonic = (mnemonic: string) => {
  const normalized = normalizeMnemonic(mnemonic);
  const wordsCount = normalized.split(' ').length;
  if (wordsCount !== 12 && wordsCount !== 24) {
    return false;
  }
  return Mnemonic.isValidMnemonic(normalized);
};

export const deriveEthereumAccount = (mnemonic: string): DerivedWallet => {
  const normalized = normalizeMnemonic(mnemonic);
  if (!isValidImportMnemonic(normalized)) {
    throw new Error('Invalid 12/24-word BIP-39 mnemonic.');
  }

  const signer = HDNodeWallet.fromPhrase(normalized, undefined, ETH_DERIVATION_PATH);

  return {
    mnemonic: normalized,
    address: getAddress(signer.address),
  };
};

export const createNewWallet = (): DerivedWallet => {
  const randomWallet = Wallet.createRandom();

  if (!randomWallet.mnemonic?.phrase) {
    throw new Error('Failed to generate mnemonic phrase.');
  }

  return deriveEthereumAccount(randomWallet.mnemonic.phrase);
};
