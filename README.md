# ConfiLend — Confidential DeFi Lending Protocol

> Built for PL_Genesis: Frontiers of Collaboration Hackathon · Zama Bounty Track

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-blue.svg)](https://soliditylang.org/)
[![Zama fhEVM](https://img.shields.io/badge/Zama-fhEVM-purple.svg)](https://www.zama.ai/)

---

## 🔐 What is ConfiLend?

ConfiLend is a confidential DeFi lending protocol built on Zama's fhEVM. It enables users to **request loans, post collateral, and maintain credit scores — all without exposing sensitive financial data on-chain**.

On traditional DeFi protocols, loan amounts, collateral values, and user balances are publicly visible. This exposes users to front-running, targeted attacks, and privacy violations that prevent institutional adoption.

ConfiLend solves this using **Fully Homomorphic Encryption (FHE)** — sensitive values remain encrypted at all times, even during smart contract execution.

---

## 🎯 Problem Statement

Public blockchains are transparent by default:
- Loan amounts are visible to competitors and attackers
- Collateral positions can be targeted for liquidation
- Credit scores reveal sensitive financial history
- Institutions cannot participate without exposing strategy

**ConfiLend brings confidentiality to on-chain lending without sacrificing verifiability.**

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 Encrypted Balances | Token balances stored as `euint64` — never exposed on-chain |
| 🏦 Confidential Loans | Loan principal and collateral encrypted end-to-end |
| 📊 Private Credit Scores | Credit scores stored as `euint32` — only borrower and protocol can decrypt |
| ✅ Encrypted Comparisons | Collateral checks run on ciphertext via homomorphic operations |
| 🔑 Programmable Access | ACL controls who can decrypt specific loan data |
| 💸 Confidential ERC20 | Full ERC20 token with encrypted transfer amounts |

---

## 🏗️ Architecture
```
┌─────────────────────────────────────────────────┐
│                   User Browser                   │
│         (fhevmjs encrypts inputs locally)        │
└─────────────────┬───────────────────────────────┘
                  │ encrypted inputs (einput)
                  ▼
┌─────────────────────────────────────────────────┐
│              Zama fhEVM Network                  │
│                                                  │
│  ┌─────────────────┐    ┌────────────────────┐  │
│  │ConfidentialToken│    │    ConfiLend        │  │
│  │                 │    │                    │  │
│  │ euint64 balances│◄───│ euint64 principal  │  │
│  │ euint64 allowance    │ euint64 collateral │  │
│  │ encrypted xfer  │    │ euint32 creditScore│  │
│  └─────────────────┘    └────────────────────┘  │
│                                                  │
│         Zama Coprocessor (FHE operations)        │
└─────────────────────────────────────────────────┘
```

---

## 🔧 Tech Stack

- **Smart Contracts:** Solidity 0.8.24
- **FHE Library:** Zama fhEVM (`fhevm` v0.x)
- **Encrypted Types:** `euint32`, `euint64`, `ebool`, `einput`
- **Development:** Hardhat 3, TypeScript, Node Test Runner
- **Network:** Zama Devnet (chainId: 8009)

---

## 📦 Smart Contracts

### `ConfidentialToken.sol`
A fully confidential ERC20 token where:
- Balances are stored as `euint64` (encrypted 64-bit integers)
- Transfer amounts are passed as `einput` (encrypted inputs from client)
- Allowances are encrypted and verified homomorphically
- Balance checks use `TFHE.le()` for encrypted comparisons

### `ConfiLend.sol`
The core lending protocol where:
- Loan principals stored as `euint64`
- Collateral amounts stored as `euint64`
- Credit scores stored as `euint32`
- Repayment sufficiency checked via `TFHE.ge()` on ciphertext
- Access control via `TFHE.allow()` — only borrower and owner can decrypt

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 20
- npm >= 10

### Installation
```bash
git clone https://github.com/Mestarkris/confilend.git
cd confilend
npm install
```

### Compile Contracts
```bash
npx hardhat build
```

### Run Tests
```bash
npm install --save-dev tsx
node --import tsx/esm --test test/ConfiLend.test.ts
```

### Deploy Locally
```bash
# Terminal 1 — start local node
npx hardhat node

# Terminal 2 — deploy
npx hardhat run scripts/deploy.ts
```

### Deploy to Zama Devnet
```bash
# Add your private key to .env
echo "PRIVATE_KEY=your_private_key_here" > .env

# Deploy
npx hardhat run scripts/deploy.ts --network zama
```

---

## 🧪 Test Results
```
✔ should deploy with correct owner
✔ should deploy token with correct name
✔ should deploy token with correct symbol
✔ should deploy token with correct decimals
✔ should have zero total supply initially
✔ should start with zero loans
✔ should return empty loan list for new borrower
✔ should confirm token address stored in ConfiLend
✔ should confirm loanCount starts at 0
✔ should return false for non-existent loan check via getBorrowerLoans
✔ NOTE: FHE operations require Zama testnet coprocessor

tests 11 | pass 11 | fail 0
```

> ⚠️ FHE operations (mint, requestLoan, repayLoan, setCreditScore) require the Zama coprocessor and must be tested on Zama Devnet.

---

## 🔑 Key fhEVM Concepts Used

### Encrypted Input Flow
```solidity
// User encrypts amount client-side with fhevmjs
// Smart contract receives encrypted input + proof
function requestLoan(einput encryptedAmount, bytes calldata proof) external {
    euint64 amount = TFHE.asEuint64(encryptedAmount, proof);
    // amount is now an encrypted value — server never sees plaintext
}
```

### Homomorphic Comparison
```solidity
// Check if collateral >= loan amount — ON ENCRYPTED VALUES
ebool sufficient = TFHE.ge(repayAmount, loans[loanId].principal);
euint64 actual = TFHE.select(sufficient, loans[loanId].principal, repayAmount);
```

### Programmable Access Control
```solidity
// Only borrower and owner can decrypt this loan's principal
TFHE.allow(loans[loanId].principal, msg.sender);
TFHE.allow(loans[loanId].principal, owner);
```

---

## 🌍 Real-World Impact

| Use Case | Impact |
|---|---|
| **Institutional DeFi** | Banks can participate without revealing positions |
| **Under-collateralized Lending** | Private credit scores enable trust-based lending |
| **Compliance-Friendly Privacy** | Regulators can be granted decrypt access via ACL |
| **Dark Pool Lending** | Large loans executed without market impact |

---

## 🗺️ Roadmap

- [ ] Deploy to Zama Devnet
- [ ] Frontend with fhevmjs SDK integration
- [ ] Gateway decrypt flow for balance viewing
- [ ] Interest rate calculation on encrypted amounts
- [ ] Multi-collateral support
- [ ] Liquidation engine with encrypted threshold checks

---

## 👤 Author

Built with ❤️ for the PL_Genesis Hackathon · Zama Bounty Track

---

## 📄 License

MIT

---

## 📡 Deployed Contracts — Sepolia Testnet

| Contract | Address |
|---|---|
| ConfidentialToken | [0xec3136dF0443c9BC8A7ac61b28f7F35b32be7da9](https://sepolia.etherscan.io/address/0xec3136dF0443c9BC8A7ac61b28f7F35b32be7da9) |
| ConfiLend | [0x2bFbd63FbbaC6B944A30b4Dd596F91A1A0200fd1](https://sepolia.etherscan.io/address/0x2bFbd63FbbaC6B944A30b4Dd596F91A1A0200fd1) |

> Network: Ethereum Sepolia Testnet (ChainID: 11155111)
> Deployed: March 2026
