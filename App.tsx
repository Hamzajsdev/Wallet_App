import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import QRCode from 'react-native-qrcode-svg';
import { ETH_RPC_URL } from './src/config/env';
import { fetchEthBalance } from './src/services/balance';
import {
  clearMnemonic,
  loadMnemonic,
  saveMnemonic,
} from './src/services/storage';
import {
  createNewWallet,
  deriveEthereumAccount,
  isValidImportMnemonic,
} from './src/services/wallet';

type WalletState = {
  mnemonic: string;
  address: string;
};

const App = () => {
  const [isBooting, setIsBooting] = useState(true);
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [balance, setBalance] = useState<string>('0.0');
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState<string>('');
  const [createMnemonic, setCreateMnemonic] = useState('');
  const [createConfirmed, setCreateConfirmed] = useState(false);
  const [isGeneratingWallet, setIsGeneratingWallet] = useState(false);
  const [isCompletingWallet, setIsCompletingWallet] = useState(false);
  const [importMnemonic, setImportMnemonic] = useState('');
  const [importError, setImportError] = useState('');
  const [isImportingWallet, setIsImportingWallet] = useState(false);
  const [onboardingMode, setOnboardingMode] = useState<'create' | 'import'>(
    'create',
  );
  const [showSeedWarning, setShowSeedWarning] = useState(false);
  const [showSeedValue, setShowSeedValue] = useState(false);

  const words = useMemo(
    () => (createMnemonic ? createMnemonic.split(' ') : []),
    [createMnemonic],
  );

  const waitForNextPaint = () =>
    new Promise<void>(resolve => {
      requestAnimationFrame(() => resolve());
    });

  const hydrateWallet = async () => {
    const storedMnemonic = await loadMnemonic();
    if (!storedMnemonic) {
      return;
    }
    const account = deriveEthereumAccount(storedMnemonic);
    setWallet(account);
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await hydrateWallet();
      } catch (error) {
        await clearMnemonic();
      } finally {
        setIsBooting(false);
      }
    };

    bootstrap();
  }, []);

  const refreshBalance = async (address: string) => {
    setBalanceLoading(true);
    setBalanceError('');

    try {
      const nextBalance = await fetchEthBalance(address, ETH_RPC_URL);
      setBalance(nextBalance);
    } catch (error) {
      setBalanceError('Unable to fetch balance from RPC.');
    } finally {
      setBalanceLoading(false);
    }
  };

  useEffect(() => {
    if (!wallet) {
      return;
    }
    refreshBalance(wallet.address);
  }, [wallet]);

  const handleGeneratedWallet = async () => {
    setIsGeneratingWallet(true);
    await waitForNextPaint();

    try {
      const generated = createNewWallet();
      setCreateMnemonic(generated.mnemonic);
      setCreateConfirmed(false);
    } finally {
      setIsGeneratingWallet(false);
    }
  };

  const handleCompleteWallet = async (mnemonic: string) => {
    const account = deriveEthereumAccount(mnemonic);
    await saveMnemonic(account.mnemonic);
    setWallet(account);
    setShowSeedWarning(false);
    setShowSeedValue(false);
    setImportError('');
  };

  const handleImportWallet = async () => {
    if (!isValidImportMnemonic(importMnemonic)) {
      setImportError('Enter a valid 12 or 24-word mnemonic phrase.');
      return;
    }

    setIsImportingWallet(true);
    await waitForNextPaint();

    try {
      await handleCompleteWallet(importMnemonic);
      setImportMnemonic('');
    } catch (error) {
      setImportError('Unable to import wallet. Please verify the phrase.');
    } finally {
      setIsImportingWallet(false);
    }
  };

  const handleCreateWalletContinue = async () => {
    if (!createMnemonic) {
      return;
    }

    setIsCompletingWallet(true);
    await waitForNextPaint();

    try {
      await handleCompleteWallet(createMnemonic);
    } catch (error) {
      Alert.alert('Unable to continue', 'Please try again.');
    } finally {
      setIsCompletingWallet(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset wallet',
      'This will erase your wallet from this device.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await clearMnemonic();
            setWallet(null);
            setCreateMnemonic('');
            setCreateConfirmed(false);
            setImportMnemonic('');
            setImportError('');
            setOnboardingMode('create');
            setBalance('0.0');
            setBalanceError('');
            setShowSeedWarning(false);
            setShowSeedValue(false);
          },
        },
      ],
    );
  };

  const renderLoading = () => (
    <SafeAreaView style={styles.container}>
      <View style={styles.centeredCard}>
        <ActivityIndicator size="large" color="#122f57" />
        <Text style={styles.subtleText}>Loading wallet...</Text>
      </View>
    </SafeAreaView>
  );

  const renderOnboarding = () => (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Mini Trust Wallet</Text>
        <Text style={styles.subtleText}>
          Create or import your Ethereum wallet.
        </Text>

        <View style={styles.segmentWrapper}>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              onboardingMode === 'create' && styles.segmentButtonActive,
            ]}
            onPress={() => setOnboardingMode('create')}
          >
            <Text
              style={[
                styles.segmentText,
                onboardingMode !== 'create' && styles.segmentTextInactive,
              ]}
            >
              Create
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              onboardingMode === 'import' && styles.segmentButtonActive,
            ]}
            onPress={() => setOnboardingMode('import')}
          >
            <Text
              style={[
                styles.segmentText,
                onboardingMode !== 'import' && styles.segmentTextInactive,
              ]}
            >
              Import
            </Text>
          </TouchableOpacity>
        </View>

        {onboardingMode === 'create' ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Create New Wallet</Text>
            <TouchableOpacity
              style={[
                styles.primaryButton,
                isGeneratingWallet && styles.disabledButton,
              ]}
              disabled={isGeneratingWallet}
              onPress={handleGeneratedWallet}
            >
              {isGeneratingWallet ? (
                <View style={styles.buttonLoadingRow}>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.primaryButtonText}>Generating...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>
                  Generate 12-word seed
                </Text>
              )}
            </TouchableOpacity>

            {createMnemonic ? (
              <>
                <View style={styles.wordsGrid}>
                  {words.map((word, index) => (
                    <View key={`${word}-${index}`} style={styles.wordPill}>
                      <Text style={styles.wordText}>
                        {index + 1}. {word}
                      </Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setCreateConfirmed(prev => !prev)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      createConfirmed && styles.checkboxChecked,
                    ]}
                  />
                  <Text style={styles.checkboxLabel}>
                    I have backed up this seed phrase.
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    (!createConfirmed || isCompletingWallet) &&
                      styles.disabledButton,
                  ]}
                  disabled={!createConfirmed || isCompletingWallet}
                  onPress={handleCreateWalletContinue}
                >
                  {isCompletingWallet ? (
                    <View style={styles.buttonLoadingRow}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.primaryButtonText}>Processing...</Text>
                    </View>
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Continue to Wallet
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Import Wallet</Text>
            <TextInput
              value={importMnemonic}
              onChangeText={text => {
                setImportMnemonic(text);
                setImportError('');
              }}
              placeholder="Enter 12 or 24-word seed phrase"
              multiline
              autoCapitalize="none"
              style={styles.input}
            />
            {importError ? (
              <Text style={styles.errorText}>{importError}</Text>
            ) : null}
            <TouchableOpacity
              style={[
                styles.primaryButton,
                isImportingWallet && styles.disabledButton,
              ]}
              disabled={isImportingWallet}
              onPress={handleImportWallet}
            >
              {isImportingWallet ? (
                <View style={styles.buttonLoadingRow}>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={styles.primaryButtonText}>Importing...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>Import Wallet</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );

  const renderWallet = () => {
    if (!wallet) {
      return null;
    }

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity onPress={() => setWallet(null)}>
              <Text style={styles.backButtonText}>back</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Wallet Home</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Ethereum Address (EIP-55)</Text>
            <Text selectable style={styles.addressText}>
              {wallet.address}
            </Text>
            <View style={styles.qrWrap}>
              <QRCode value={wallet.address} size={180} />
            </View>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => {
                Clipboard.setString(wallet.address);
                Alert.alert('Copied', 'Address copied to clipboard.');
              }}
            >
              <Text style={styles.secondaryButtonText}>Copy Address</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Balance</Text>
            {balanceLoading ? (
              <ActivityIndicator size="small" color="#122f57" />
            ) : (
              <Text style={styles.balanceText}>
                {Number(balance).toFixed(6)} ETH
              </Text>
            )}
            {balanceError ? (
              <Text style={styles.errorText}>{balanceError}</Text>
            ) : null}
            <TouchableOpacity
              style={[
                styles.secondaryButton,
                balanceLoading && styles.disabledButton,
              ]}
              disabled={balanceLoading}
              onPress={() => refreshBalance(wallet.address)}
            >
              {balanceLoading ? (
                <View style={styles.buttonLoadingRow}>
                  <ActivityIndicator size="small" color="#122f57" />
                  <Text style={styles.secondaryButtonText}>Refreshing...</Text>
                </View>
              ) : (
                <Text style={styles.secondaryButtonText}>Refresh Balance</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={{...styles.card, marginBottom:70}}>
            <Text style={styles.sectionTitle}>Settings</Text>
            {!showSeedWarning && !showSeedValue ? (
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => {
                  setShowSeedWarning(true);
                  setShowSeedValue(false);
                }}
              >
                <Text style={styles.secondaryButtonText}>
                  Reveal / Backup Seed
                </Text>
              </TouchableOpacity>
            ) : null}

            {showSeedWarning && !showSeedValue ? (
              <View style={styles.warningBox}>
                <Text style={styles.warningTitle}>Warning</Text>
                <Text style={styles.warningText}>
                  Never share your seed phrase. Anyone with this phrase can
                  control your funds.
                </Text>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => {
                    setShowSeedValue(true);
                    setShowSeedWarning(false);
                  }}
                >
                  <Text style={styles.primaryButtonText}>
                    I Understand, Show Seed
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {showSeedValue ? (
              <View style={styles.seedBox}>
                <Text style={styles.sectionTitle}>Your Seed Phrase</Text>
                <Text selectable style={styles.seedText}>
                  {wallet.mnemonic}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity style={styles.dangerButton} onPress={handleReset}>
              <Text style={styles.dangerButtonText}>Reset Wallet</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  };

  if (isBooting) {
    return (
      <>
        <StatusBar
          translucent
          backgroundColor="#ffffff"
          barStyle="dark-content"
        />
        {renderLoading()}
      </>
    );
  }

  if (!wallet) {
    return (
      <>
        <StatusBar
          translucent
          backgroundColor="#ffffff"
          barStyle="dark-content"
        />
        {renderOnboarding()}
      </>
    );
  }

  return (
    <>
      <StatusBar
        translucent
        backgroundColor="#ffffff"
        barStyle="dark-content"
      />
      {renderWallet()}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef3f8',
  },
  scrollContent: {
    padding: 16,
    gap: 12,
    marginTop:40,
  },
  centeredCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  backButtonText:{
    color: '#122f57',
     fontWeight: '600',
     backgroundColor: '#dbe7f3',
     paddingHorizontal: 10,
     paddingVertical: 6,
     borderRadius: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f2442',
  },
  subtleText: {
    color: '#3d4d63',
    fontSize: 15,
    marginTop: 6,
    marginBottom: 12,
  },
  segmentWrapper: {
    flexDirection: 'row',
    borderRadius: 12,
    backgroundColor: '#dbe7f3',
    padding: 4,
    marginBottom: 6,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: '#122f57',
  },
  segmentText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  segmentTextInactive: {
    color: '#122f57',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    gap: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#122f57',
  },
  primaryButton: {
    backgroundColor: '#122f57',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  buttonLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: '#dbe7f3',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#122f57',
    fontWeight: '700',
  },
  dangerButton: {
    backgroundColor: '#7f1d1d',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  dangerButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  wordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordPill: {
    backgroundColor: '#eff4fa',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  wordText: {
    color: '#122f57',
    fontWeight: '600',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 6,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#122f57',
  },
  checkboxChecked: {
    backgroundColor: '#122f57',
  },
  checkboxLabel: {
    color: '#22364f',
  },
  input: {
    minHeight: 100,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#c4d1df',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0f2442',
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#7f1d1d',
    fontWeight: '600',
  },
  addressText: {
    color: '#0f2442',
    fontWeight: '600',
    lineHeight: 21,
  },
  qrWrap: {
    alignItems: 'center',
    marginVertical: 10,
  },
  balanceText: {
    color: '#0f2442',
    fontWeight: '800',
    fontSize: 24,
  },
  warningBox: {
    backgroundColor: '#fff5e5',
    borderColor: '#f59e0b',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  warningTitle: {
    color: '#92400e',
    fontWeight: '800',
  },
  warningText: {
    color: '#92400e',
    lineHeight: 20,
  },
  seedBox: {
    backgroundColor: '#eef3f8',
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  seedText: {
    color: '#0f2442',
    lineHeight: 20,
    fontWeight: '600',
  },
});

export default App;
