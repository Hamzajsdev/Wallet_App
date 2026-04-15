# Mini Trust Wallet (React Native + TypeScript)

Tiny ETH wallet MVP implementing:
- Create wallet (12-word BIP-39 phrase)
- Import wallet (12/24-word phrase validation)
- Derive ETH account at m/44'/60'/0'/0/0
- Show EIP-55 checksum address + QR + Copy button
- Fetch live ETH balance from configurable RPC
- Settings with warning-gated seed reveal and wallet reset

Strict non-goals are intentionally excluded:
- No send transactions
- No token list / NFTs / dapps
- No multichain

## Setup

1. Install dependencies:

```sh
npm install
```

2. Create env file from example:

```sh
cp .env.example .env
```

3. Set your RPC URL in `.env`:

```env
ETH_RPC_URL=https://cloudflare-eth.com
```

Cloudflare references:
- https://developers.cloudflare.com/web3/ethereum-gateway/
- https://blog.cloudflare.com/cloudflare-ethereum-gateway/

4. Run app:

```sh
npx react-native run-android
```

For iOS:

```sh
cd ios && bundle exec pod install && cd ..
npx react-native run-ios
```

## Test

```sh
npm test
```

Fixture requirement covered:
- Mnemonic: `test test test test test test test test test test test junk`
- Path: `m/44'/60'/0'/0/0`
- Expected address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`

## Architecture Notes

- `src/services/wallet.ts`
	- BIP-39 validation for 12/24 words
	- ETH derivation at `m/44'/60'/0'/0/0`
	- EIP-55 checksum address formatting via ethers
- `src/services/storage.ts`
	- Secure mnemonic persistence using iOS Keychain / Android Keystore through `react-native-keychain`
- `src/services/balance.ts`
	- ETH balance fetch using public JSON-RPC provider
- `src/config/env.ts`
	- Reads `ETH_RPC_URL` from `.env` (fallback to Cloudflare endpoint)
- `App.tsx`
	- Onboarding: create/import
	- Wallet Home: checksum address, QR, copy, live balance
	- Settings: warning-gated seed reveal, reset wallet

## Security Notes

- Mnemonic is stored only in secure platform storage via keychain/keystore abstraction.
- Seed reveal is behind a clear warning step.
- Reset clears secure storage credentials.
- No transaction signing/broadcasting is included in MVP scope.

## AI Usage

Tools and prompts used:
- Tool: GitHub Copilot Chat (GPT-5.3-Codex)
- Prompt intent:
	- Build exact MVP from provided task document
	- Implement create/import + derivation + checksum + QR + balance + settings
	- Add env config, tests, and README deliverables

Files touched with AI assistance:
- `App.tsx`
- `index.js`
- `babel.config.js`
- `jest.config.js`
- `.env.example`
- `src/config/env.ts`
- `src/types/env.d.ts`
- `src/services/wallet.ts`
- `src/services/storage.ts`
- `src/services/balance.ts`
- `__tests__/App.test.tsx`
- `__mocks__/env.ts`
- `README.md`

All generated code was reviewed and adjusted for the assignment requirements.

## Out-of-Time Checklist

- [ ] Add navigation stack (optional UX polish)
- [ ] Add explicit "Confirm Seed" step with word-order verification
- [ ] Add e2e tests (Detox)
- [ ] Improve empty/error/retry states for offline RPC failures
