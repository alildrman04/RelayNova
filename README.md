# Relay Nova

> **FHE-Powered Encrypted Team Relay Challenge Platform**
> Building the future of fair competition with Fully Homomorphic Encryption on Ethereum

[![Live Demo](https://img.shields.io/badge/demo-live-success)](https://relaynova.vercel.app)
[![Contract](https://img.shields.io/badge/contract-verified-blue)](https://sepolia.etherscan.io/address/0x86e7b131717E106dD0600aA2414eA3f3EF06eCa3)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## 📖 Table of Contents

- [Overview](#overview)
- [Why FHE Matters](#why-fhe-matters)
- [How It Works](#how-it-works)
- [Game Mechanics](#game-mechanics)
- [Smart Contract Architecture](#smart-contract-architecture)
- [Technical Stack](#technical-stack)
- [Getting Started](#getting-started)
- [Demo Video](#demo-video)
- [Roadmap](#roadmap)

---

## 🎯 Overview

**Relay Nova** is a decentralized team relay challenge platform that leverages **Fully Homomorphic Encryption (FHE)** to ensure complete fairness and prevent gaming the system. Unlike traditional competitions where scores are public and manipulable, Relay Nova encrypts all performance data end-to-end, revealing results only after the competition deadline.

### Key Features

- 🔐 **End-to-End Encryption**: All scores encrypted with FHE before submission
- 🎲 **Provably Fair**: No one can see intermediate results, preventing strategic manipulation
- 🏆 **Team-Based Competition**: Join forces with your team to win
- 💰 **Automated Prize Distribution**: Smart contract handles all payouts
- 🔄 **Refund Mechanism**: Automatic refunds for ties or cancellations
- 🌐 **Transparent & Verifiable**: All operations on-chain and auditable

---

## 🔬 Why FHE Matters

### The Problem with Traditional On-Chain Competitions

In typical blockchain-based competitions:
- ❌ All data is publicly visible during the event
- ❌ Players can adjust strategies based on current standings
- ❌ Late participants have information advantages
- ❌ Organizers could manipulate outcomes before revelation
- ❌ Sybil attacks and collusion are easier to coordinate

### The FHE Solution

**Fully Homomorphic Encryption (FHE)** allows computations on encrypted data without decryption:

```
Player submits: Time = 125ms
↓ (FHE Encryption)
Stored on-chain: euint64(encrypted_value)
↓ (Homomorphic Addition)
Team Total: Sum of encrypted times
↓ (After deadline, authorized decryption)
Final Result: Team A = 1250ms, Team B = 1180ms → Team B wins!
```

### Benefits

1. **Information Hiding**: No one knows scores until revelation
2. **Computation on Encrypted Data**: Smart contract can sum encrypted times without seeing individual values
3. **Trustless Revelation**: Only authorized parties can decrypt at the designated time
4. **Front-Running Prevention**: Impossible to game the system based on current standings
5. **Privacy Preservation**: Individual scores remain private (only team totals revealed)

### Real-World Applications

- **Sports Competitions**: Fair scoring without intermediate leaderboards
- **Sealed-Bid Auctions**: Bid amounts hidden until auction ends
- **Confidential Voting**: Vote counts without revealing individual votes
- **Financial Derivatives**: Price feeds with privacy guarantees
- **Supply Chain**: Encrypted inventory tracking

---

## 🎮 How It Works

### Phase 1: Relay Creation

```solidity
Organizer creates relay with:
- Unique relay ID
- Team names (up to 6 teams)
- Entry fee (in ETH)
- Duration (deadline timestamp)
```

**Example:**
```javascript
createRelay({
  relayId: "summer-sprint-2024",
  teams: ["Lightning", "Thunder", "Storm", "Blaze"],
  entryFee: 0.01 ETH,
  deadline: "2024-12-31 23:59:59"
})
```

### Phase 2: Player Participation

1. **Select Team**: Choose from available teams
2. **Encrypt Performance**: Use FHE SDK to encrypt your time/score
3. **Submit Entry**: Pay entry fee + submit encrypted data with proof
4. **On-Chain Storage**: Contract stores `euint64` and adds to team total

```javascript
// Frontend encryption
const fheInstance = await initFHE();
const { data, proof } = await encryptUint64(
  timeInMs,  // e.g., 125
  contractAddress,
  userAddress
);

// Smart contract (Solidity)
euint64 timeCipher = FHE.fromExternal(data, proof);
teamStats.totalTime = FHE.add(teamStats.totalTime, timeCipher);
```

### Phase 3: Result Revelation

**After deadline passes:**

1. **Organizer triggers decryption**:
   ```solidity
   requestReplicaReveal(relayId)
   ```

2. **fhEVM Gateway processes request**:
   - Validates authorization
   - Decrypts all team totals
   - Returns plaintext values

3. **Callback writes results**:
   ```solidity
   revealReplicaCallback(relayId, decryptedTimes[])
   // Determines winning team (shortest time)
   // Marks relay as settled
   ```

4. **Winners claim prizes**:
   ```solidity
   claimReplicaPrize(relayId)
   // Prize pool ÷ winning team member count
   ```

### Phase 4: Prize Distribution

**Winning Team:**
```
Prize per member = Total Prize Pool ÷ Team Member Count
```

**Tied or Cancelled:**
```
Refund per participant = Entry Fee (full refund)
```

---

## 🎲 Game Mechanics

### Scoring System

- **Metric**: Time in milliseconds (lower is better)
- **Aggregation**: Team total = Sum of all member times
- **Winner**: Team with lowest total time

### Entry Rules

- ✅ Each address can join multiple relays
- ✅ Each address can only join ONE team per relay
- ✅ Must pay exact entry fee
- ✅ Must submit valid FHE proof
- ❌ Cannot join after deadline

### Prize Pool Calculation

```
Initial Pool = 0
For each participant:
  Pool += Entry Fee

Organizer receives 0% (fully decentralized)
Winners split 100% of pool
```

### Edge Cases

| Scenario | Outcome |
|----------|---------|
| **Single Winner** | Team members split prize pool equally |
| **Tie (2+ teams)** | All participants get full refund |
| **Cancelled** | All participants get full refund |
| **No participants** | Relay cancelled automatically |

---

## 🏗️ Smart Contract Architecture

### Contract Overview

```
┌─────────────────────────────────────────────────────────┐
│                     RelayNova.sol                       │
│                   (Main Contract)                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │   Relay      │  │  Team Stats  │  │  Encryption │ │
│  │  Management  │  │  Tracking    │  │  Layer      │ │
│  └──────────────┘  └──────────────┘  └─────────────┘ │
│         │                  │                 │         │
│         └──────────────────┴─────────────────┘         │
│                         │                               │
│                         ▼                               │
│              ┌────────────────────┐                    │
│              │  fhEVM Gateway     │                    │
│              │  (Decryption)      │                    │
│              └────────────────────┘                    │
└─────────────────────────────────────────────────────────┘
```

### Core Data Structures

```solidity
struct ReplicaRelay {
    address organizer;
    uint256 entryFee;
    uint256 lockTime;        // Deadline timestamp
    uint256 prizePool;       // Accumulated entry fees
    bool cancelled;
    bool settled;            // Results revealed?
    uint8 winningTeam;       // 255 = tie, 0-5 = winner
    bool publiclyDecryptable;
}

struct TeamStats {
    euint64 totalTime;       // FHE encrypted sum
    uint64 revealedTime;     // Plaintext after decryption
    uint16 memberCount;      // Number of participants
}

struct Entry {
    uint8 teamIndex;         // Which team (0-5)
    euint64 timeCipher;      // Individual encrypted time
    bool claimed;            // Prize/refund claimed?
}
```

### Key Functions

#### Organizer Functions
```solidity
function createReplicaRelay(
    string relayId,
    string[] teamNames,
    uint256 entryFee,
    uint256 duration
) external
```

```solidity
function requestReplicaReveal(string relayId) external
// Triggers fhEVM decryption gateway
```

#### Player Functions
```solidity
function enterReplicaRelay(
    string relayId,
    uint8 teamIndex,
    bytes encryptedTime,  // FHE encrypted data
    bytes inputProof      // Zero-knowledge proof
) external payable
```

```solidity
function claimReplicaPrize(string relayId) external
// Winners claim their share
```

```solidity
function claimReplicaRefund(string relayId) external
// Refund for ties/cancellations
```

#### View Functions
```solidity
function getReplicaRelay(string relayId)
    returns (ReplicaRelay memory)

function getReplicaTeamNames(string relayId)
    returns (string[] memory)

function getReplicaTeamStats(string relayId)
    returns (TeamStats[] memory)

function listReplicaRelays()
    returns (string[] memory)
```

### FHE Integration Flow

```
┌─────────────┐
│   Player    │
└──────┬──────┘
       │ 1. Generate encrypted time
       │    (using FHE SDK client-side)
       ▼
┌─────────────────────────────┐
│   encryptUint64(125ms)      │
│   → {data, proof}           │
└──────┬──────────────────────┘
       │ 2. Submit to contract
       ▼
┌────────────────────────────────────────┐
│  RelayNova.enterReplicaRelay()         │
│  → FHE.fromExternal(data, proof)       │
│  → euint64 timeCipher                  │
│  → FHE.add(teamTotal, timeCipher)      │
└──────┬─────────────────────────────────┘
       │ 3. Store encrypted sum
       │
       │ ... deadline passes ...
       │
       │ 4. Organizer requests reveal
       ▼
┌────────────────────────────────────────┐
│  requestReplicaReveal(relayId)         │
│  → Gateway.requestDecryption()         │
└──────┬─────────────────────────────────┘
       │ 5. Gateway decrypts
       ▼
┌────────────────────────────────────────┐
│  fhEVM Gateway (off-chain)             │
│  → Decrypt euint64 values              │
│  → Return plaintext uint64[]           │
└──────┬─────────────────────────────────┘
       │ 6. Callback with results
       ▼
┌────────────────────────────────────────┐
│  revealReplicaCallback()               │
│  → Write decrypted times               │
│  → Determine winner (min time)         │
│  → Set settled = true                  │
└────────────────────────────────────────┘
```

### Security Features

- ✅ **ReentrancyGuard**: Prevents reentrancy attacks on claims
- ✅ **Access Control**: Only organizer can trigger reveal
- ✅ **Time Locks**: Entries locked after deadline
- ✅ **FHE Verification**: All encrypted inputs validated with proofs
- ✅ **Safe Math**: Built-in overflow protection
- ✅ **Event Logging**: All state changes emit events

### Events

```solidity
event RelayCreated(string indexed relayId, address organizer);
event PlayerEntered(string indexed relayId, address player, uint8 team);
event RelaySettled(string indexed relayId, uint8 winningTeam);
event PrizeClaimed(string indexed relayId, address winner, uint256 amount);
event RefundClaimed(string indexed relayId, address player, uint256 amount);
```

---

## 🛠️ Technical Stack

### Smart Contracts
- **Solidity** `^0.8.24`
- **Zama fhEVM** - Fully Homomorphic Encryption library
- **Hardhat** - Development environment
- **Sepolia Testnet** - Deployment network

### Frontend
- **React** 18 + **TypeScript**
- **Vite** - Build tool
- **Tailwind CSS** + **shadcn/ui** - Styling
- **Framer Motion** - Animations

### Web3 Integration
- **Wagmi v2** - React Hooks for Ethereum
- **RainbowKit** - Wallet connection UI
- **Viem** - Ethereum interaction library

### FHE SDK
- **Zama RelayerSDK** (CDN)
- **Client-side encryption** before blockchain submission
- **Zero-knowledge proofs** for encrypted inputs

### Deployment
- **Vercel** - Frontend hosting
- **Sepolia Etherscan** - Contract verification

---

## 🚀 Getting Started

### Prerequisites

```bash
Node.js >= 18
npm or yarn
MetaMask or compatible Web3 wallet
Sepolia ETH (get from faucet)
```

### Installation

```bash
# Clone repository
git clone https://github.com/your-repo/relay-nova.git
cd relay-nova

# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
```

### Environment Setup

Create `.env` in root directory:

```env
PRIVATE_KEY=0x...your_private_key
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

### Compile & Deploy Contract

```bash
# Compile contracts
npx hardhat compile

# Deploy to Sepolia
npx hardhat run scripts/deploy.js --network sepolia

# Seed demo data (optional)
node scripts/seed-relays.js
```

### Run Frontend Locally

```bash
cd frontend
npm run dev
# Visit http://localhost:8080
```

### Update Contract Address

After deployment, update the contract address in:

```typescript
// frontend/src/constants/contracts.ts
export const RELAY_NOVA_ADDRESS = '0xYourNewContractAddress';
```

---

## 🎥 Demo Video

Watch the full demonstration of Relay Nova:

**[Watch Demo Video](https://relaynova.vercel.app/vedio.mp4)**

The demo covers:
- Creating a new relay event
- Joining a team and encrypting performance data
- Viewing encrypted team standings
- Result revelation process
- Prize claiming workflow

---

## 📊 Live Deployment

- **Frontend**: [https://relaynova.vercel.app](https://relaynova.vercel.app)
- **Contract**: [`0x86e7b131717E106dD0600aA2414eA3f3EF06eCa3`](https://sepolia.etherscan.io/address/0x86e7b131717E106dD0600aA2414eA3f3EF06eCa3)
- **Network**: Ethereum Sepolia Testnet (Chain ID: 11155111)

---

## 🗺️ Roadmap

### ✅ Phase 1 - MVP (Completed)
- [x] Core smart contract with FHE
- [x] Basic relay creation and participation
- [x] Encrypted score submission
- [x] Result revelation mechanism
- [x] Prize distribution system
- [x] Frontend UI/UX
- [x] Sepolia testnet deployment

### 🔄 Phase 2 - Enhanced Features (In Progress)
- [ ] Multi-token support (ERC20 entry fees)
- [ ] NFT badges for winners
- [ ] Leaderboard history
- [ ] Advanced analytics dashboard
- [ ] Mobile responsive optimization

### 📅 Phase 3 - Advanced Mechanics (Planned)
- [ ] Dynamic team formation
- [ ] Tournament brackets
- [ ] Handicap systems
- [ ] Sponsor integration
- [ ] DAO governance for platform parameters

### 🌍 Phase 4 - Mainnet & Scaling (Future)
- [ ] Audit by security firm
- [ ] Mainnet deployment
- [ ] Layer 2 integration (zkSync, Arbitrum)
- [ ] Cross-chain relay competitions
- [ ] Mobile app (iOS/Android)

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Zama** - For pioneering FHE on Ethereum
- **Ethereum Foundation** - For Sepolia testnet
- **OpenZeppelin** - For security best practices
- **Community** - For feedback and support

---

## 📧 Contact

- **Website**: [https://relaynova.vercel.app](https://relaynova.vercel.app)
- **GitHub**: [Your GitHub Profile](https://github.com/your-profile)
- **Twitter**: [@RelayNova](https://twitter.com/relaynova)
- **Discord**: [Join our community](https://discord.gg/relaynova)

---

<div align="center">

**Built with ❤️ using Fully Homomorphic Encryption**

*Making blockchain competitions truly fair and private*

</div>
