# Blockchain — CreditScoreVerifier

## Prerequisites
```bash
pip install web3 py-solc-x
npm install -g ganache   # or use docker-compose
```

## Step 1 — Start Ganache
```bash
ganache --port 8545 --deterministic --accounts 10 --defaultBalanceEther 1000
```

## Step 2 — Deploy Contract
```bash
cd blockchain
python scripts/deploy.py
# Copy CONTRACT_ADDRESS into backend/.env
```

## Step 3 — Verify a Prediction
```bash
python scripts/verify.py <prediction_hash>
```

## Contract Address
After deployment, the contract address is automatically written to `backend/.env`.

## Network Details
- Chain ID: 1337 (Ganache default)
- RPC URL: http://localhost:8545
- Contract: CreditScoreVerifier.sol (Solidity ^0.8.19)
