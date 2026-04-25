# AlgoResQ Frontend

React + AlgoKit frontend for an emergency healthcare coordination platform on Algorand.

## What this app does

- Registers hospitals on-chain with bed availability and specialist status
- Admits patients by writing hashed medical reference data to the smart contract
- Creates and responds to inter-hospital referrals on-chain
- Synchronizes hospital/referral state from Algorand Testnet for operations dashboards

## Prerequisites

- Node.js 20+
- npm 9+
- AlgoKit CLI 2+
- A deployed `EmergencySystem` app on **Algorand Testnet**

## Environment setup

Copy `.env.template` to `.env` and set values:

- `VITE_ALGOD_*` and `VITE_INDEXER_*` to Testnet endpoints
- `VITE_EMERGENCY_APP_ID` to your deployed Testnet app id

Example Testnet configuration:

```env
VITE_ENVIRONMENT=production
VITE_EMERGENCY_APP_ID=123456789
VITE_ALGOD_TOKEN=
VITE_ALGOD_SERVER=https://testnet-api.algonode.cloud
VITE_ALGOD_PORT=
VITE_ALGOD_NETWORK=testnet
VITE_INDEXER_TOKEN=
VITE_INDEXER_SERVER=https://testnet-idx.algonode.cloud
VITE_INDEXER_PORT=
```

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Wallets

- Testnet: Pera / Defly / Exodus
- Localnet: KMD wallet

## Notes

- The application writes operational events to Algorand and stores UI convenience metadata in browser local storage.
- Only hashed/opaque medical references should be sent on-chain.
