import * as Keychain from 'react-native-keychain';

const KEYCHAIN_SERVICE = 'mini-trust-wallet';
const KEYCHAIN_USERNAME = 'wallet';

export const saveMnemonic = async (mnemonic: string) => {
  await Keychain.setGenericPassword(KEYCHAIN_USERNAME, mnemonic, {
    service: KEYCHAIN_SERVICE,
  });
};

export const loadMnemonic = async () => {
  const credentials = await Keychain.getGenericPassword({
    service: KEYCHAIN_SERVICE,
  });

  if (!credentials) {
    return null;
  }

  return credentials.password;
};

export const clearMnemonic = async () => {
  await Keychain.resetGenericPassword({
    service: KEYCHAIN_SERVICE,
  });
};
