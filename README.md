# MediChain — Emergency Healthcare Platform on Algorand

> A blockchain-powered emergency healthcare coordination platform built on **Algorand Testnet**. Hospitals register on-chain, patient medical records are transferred securely via smart contracts, and an intelligent routing system directs patients to the nearest available facility.

🌐 **Live Demo:** [frontend-six-gray-23.vercel.app](https://frontend-six-gray-23.vercel.app)

---

## What Is It?

MediChain connects hospitals on the Algorand blockchain to solve real emergency healthcare problems:

- **No central point of failure** — hospital availability and patient data live on-chain
- **Instant referrals** — hospital-to-hospital transfers with test results written to the blockchain
- **Transparent routing** — patients are directed to the best available hospital using live on-chain data
- **Privacy-preserving** — only hashed medical references are stored on-chain, not raw records

---

## Features

### 🗺️ Hospital Locator
- Interactive dark map (React Leaflet + CartoDB dark tiles)
- Shows all registered hospitals with real-time bed availability
- Colour-coded status badges — Available / Limited / Full
- Filter by specialist type and distance

### 🏥 Hospital Dashboard
- Hospitals register on-chain with bed count and specialist availability
- Live capacity management — update available beds in real time
- Incoming referral queue with Accept / Reject actions
- Animated stat cards with on-chain data

### 🚑 Patient Admission
- Pre-admission form with severity triage (Low / Medium / High / Critical)
- Patient medical reference hashed and written to Algorand smart contract
- Admission history log per hospital

### 🔗 Hospital-to-Hospital Referral
- Create referrals with patient data and test results
- Receiving hospital reviews and accepts/rejects on-chain
- Full referral trail stored transparently on Algorand Testnet

### ⛓️ Blockchain Integration
- Every hospital registration, admission, and referral is an Algorand transaction
- Smart contract uses **box storage** for efficient on-chain data
- Wallet connect via Pera, Defly, or Exodus (Testnet)

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | React 18 + TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS v4 + DaisyUI v5 |
| Animations | Framer Motion |
| Map | React Leaflet + CartoDB dark tiles |
| Blockchain | Algorand Testnet |
| Smart Contracts | AlgoKit + algosdk v3 |
| Wallet | @txnlab/use-wallet-react (Pera / Defly / Exodus) |
| Deployment | Vercel |

---

## Project Structure

```
src/
├── components/
│   ├── HospitalLocator.tsx      # Interactive map with live hospital markers
│   ├── PatientAdmission.tsx     # Triage form + on-chain admission
│   ├── Dashboard.tsx            # Hospital ops panel + referral queue
│   └── ParticleBackground.tsx   # Canvas particle network background
├── hooks/
│   └── useScrollReveal.ts       # IntersectionObserver scroll animations
├── styles/
│   └── App.css                  # Full design system (neon cyber theme)
├── Home.tsx                     # Landing page with animated sections
└── main.tsx                     # App entry + wallet provider setup
```

---

## Smart Contract

The `EmergencySystem` contract (deployed on Algorand Testnet) handles:

| Action | On-Chain Operation |
|--------|--------------------|
| Register Hospital | Write hospital metadata to box storage |
| Update Capacity | Update bed count in contract state |
| Admit Patient | Store hashed patient reference + severity |
| Create Referral | Write referral record linking two hospitals |
| Accept/Reject Referral | Update referral status on-chain |

---

## Getting Started

### Prerequisites
- Node.js 20+
- AlgoKit CLI 2+
- A deployed `EmergencySystem` app on **Algorand Testnet**

### Environment Setup

Copy `.env.template` to `.env` and fill in your values:

```env
VITE_ENVIRONMENT=production
VITE_EMERGENCY_APP_ID=YOUR_DEPLOYED_APP_ID

# Algorand Testnet (free via AlgoNode)
VITE_ALGOD_TOKEN=
VITE_ALGOD_SERVER=https://testnet-api.algonode.cloud
VITE_ALGOD_PORT=
VITE_ALGOD_NETWORK=testnet

VITE_INDEXER_TOKEN=
VITE_INDEXER_SERVER=https://testnet-idx.algonode.cloud
VITE_INDEXER_PORT=
```

### Run Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

### Wallets (Testnet)
Use **Pera Wallet** or **Defly** with an Algorand Testnet account. You can fund a Testnet account for free at [bank.testnet.algorand.network](https://bank.testnet.algorand.network).

---

## Deploying to Vercel

```bash
npm install -g vercel
vercel --prod
```

Pass Testnet env vars via the Vercel dashboard or `-e` flags. The `vercel.json` handles SPA routing rewrites automatically.

---

## UI Design

- **Theme:** Neon cyber dark (`#050B14` background, cyan `#00D4FF` primary, green `#00FF88` secondary)
- **Fonts:** Orbitron (display) + Space Grotesk + JetBrains Mono
- **Effects:** Canvas particle neural network, glassmorphism cards, scan-line animations, scroll reveal, ambient glow orbs
- **Map:** CartoDB dark tiles with custom popup theming

---

## License

MIT — free to use, fork, and build on.
