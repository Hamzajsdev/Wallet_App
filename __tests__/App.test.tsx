import {
  deriveEthereumAccount,
  ETH_DERIVATION_PATH,
  isValidImportMnemonic,
} from '../src/services/wallet';

describe('wallet mnemonic derivation', () => {
  it('derives the expected hardhat default account at m/44\'/60\'/0\'/0/0', () => {
    const mnemonic =
      'test test test test test test test test test test test junk';

    const account = deriveEthereumAccount(mnemonic);

    expect(ETH_DERIVATION_PATH).toBe("m/44'/60'/0'/0/0");
    expect(account.address).toBe('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');
  });

  it('validates 12/24-word mnemonic imports', () => {
    expect(
      isValidImportMnemonic('test test test test test test test test test test test junk'),
    ).toBe(true);

    expect(isValidImportMnemonic('invalid seed phrase')).toBe(false);
  });
});
