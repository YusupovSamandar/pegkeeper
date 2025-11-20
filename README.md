# Algorithmic Stablecoin (sUSD)

## Overview

This project implements a simple algorithmic stablecoin system consisting of:
- **sUSD**: The stablecoin pegged to $1.00.
- **Bond**: Issued when price < $1.00 to absorb supply. Redeemable when price > $1.00.
- **Share**: Governance/Seigniorage token (placeholder for future governance).
- **Policy**: The core logic contract that manages expansion and contraction epochs.

## Architecture

### Contracts
- `Stablecoin.sol`: ERC20 token, mintable/burnable by Policy.
- `Bond.sol`: ERC20 token, mintable/burnable by Policy.
- `Share.sol`: ERC20 token.
- `Policy.sol`: Manages the monetary policy.
  - **Expansion**: If Price > $1.01, mints sUSD (max 5% per epoch).
  - **Contraction**: If Price < $0.99, allows users to buy Bonds with sUSD (burning sUSD).
  - **Redemption**: If Price > $1.00, allows users to redeem Bonds for sUSD 1:1.
- `OracleMock.sol`: Simulates a price feed for testing.

### Parameters
- `Target Price`: $1.00
- `Epsilon`: 1% (Expansion at $1.01, Contraction at $0.99)
- `Epoch Length`: Configurable (default 60s for test, usually 8h-24h)
- `Max Expansion`: 5% of supply per epoch
- `Max Debt Ratio`: 50% of supply

## Getting Started

### Prerequisites
- Node.js & npm

### Installation
```bash
npm install
```

### Running Tests
Run the full suite of unit and integration tests:
```bash
npx hardhat test
```

### Running Simulation
Run the off-chain simulation script to see how the policy reacts to price shocks:
```bash
npx ts-node sim/sim.ts
```
This will output logs to the console and `sim_output.json`.

### Deployment (Local)
```bash
npx hardhat node
# In a separate terminal:
npx hardhat run scripts/deploy.ts --network localhost
```

## Simulation Scenarios
The `sim/sim.ts` script runs two scenarios:
1. **Stability**: Random small fluctuations around $1.00.
2. **Price Shock**: Price drops to $0.80, users buy bonds, supply contracts, price recovers, and bonds are redeemed.

## Limitations & Security
- **Oracle Risk**: Relies on a single oracle source. In production, use Chainlink or TWAP.
- **Death Spiral**: If confidence is lost, bonds may never be redeemed.
- **Seigniorage**: Currently mints to the owner/treasury. In a full system, this would go to Share holders in a Boardroom.

## License
MIT
