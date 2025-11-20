import fs from "fs";

// Configuration
const TARGET_PRICE = 1.0;
const EPSILON = 0.01; // 1%
const MAX_EXPANSION_PERCENT = 0.05; // 5%
const MAX_DEBT_RATIO = 0.5; // 50%

// State
let sUSDSupply = 1000;
let bondSupply = 0;
let treasuryBalance = 0;
let price = 1.0;
let epoch = 0;

// Logs
const logs: any[] = [];

function logState() {
  logs.push({
    epoch,
    price: price.toFixed(4),
    sUSDSupply: sUSDSupply.toFixed(2),
    bondSupply: bondSupply.toFixed(2),
    treasuryBalance: treasuryBalance.toFixed(2),
  });
}

function runEpoch(newPrice: number) {
  price = newPrice;
  epoch++;

  if (price > TARGET_PRICE + EPSILON) {
    // Expansion
    const expansionAmount = (sUSDSupply * (price - TARGET_PRICE)) / TARGET_PRICE;
    const maxExpansion = sUSDSupply * MAX_EXPANSION_PERCENT;
    let actualExpansion = Math.min(expansionAmount, maxExpansion);
    
    sUSDSupply += actualExpansion;
    treasuryBalance += actualExpansion; // Mint to treasury
  } else if (price < TARGET_PRICE - EPSILON) {
    // Contraction (Buy Bonds)
    // Simulate users buying bonds if price is low.
    // Let's say users buy bonds equal to 10% of supply if price < 0.9
    if (price < 0.9) {
        const buyAmount = sUSDSupply * 0.1;
        // Check debt ratio
        // Bond Price = Price
        // Bonds minted = buyAmount / Price
        const bondsMinted = buyAmount / price;
        
        if (bondSupply + bondsMinted <= (sUSDSupply * MAX_DEBT_RATIO)) { // Note: sUSDSupply here is technically pre-burn, but let's simplify
             // Actually, max debt is usually against TOTAL supply (including burned?). 
             // Policy.sol uses sUSD.totalSupply() which decreases as we burn.
             // So we should check against current supply.
             
            sUSDSupply -= buyAmount;
            bondSupply += bondsMinted;
        }
    }
  } else if (price > TARGET_PRICE && bondSupply > 0) {
      // Redeem Bonds
      // If price is back to peg (or slightly above), redeem bonds.
      // Assume users redeem 20% of bonds per epoch if price > 1.0
      const redeemAmount = bondSupply * 0.2;
      bondSupply -= redeemAmount;
      sUSDSupply += redeemAmount;
  }

  logState();
}

// Scenario 1: Stability
console.log("Running Scenario 1: Stability");
for (let i = 0; i < 5; i++) {
  runEpoch(1.0 + (Math.random() * 0.02 - 0.01));
}

// Scenario 2: Price Shock & Recovery
console.log("Running Scenario 2: Price Shock & Recovery");
// Shock
runEpoch(0.90);
runEpoch(0.80); // Users buy bonds here
runEpoch(0.85); // Users buy bonds here
runEpoch(0.95);
runEpoch(1.00);
runEpoch(1.05); // Expansion
runEpoch(1.10); // Expansion
runEpoch(1.02); // Redeem bonds

// Output logs
console.log(JSON.stringify(logs, null, 2));
fs.writeFileSync("sim_output.json", JSON.stringify(logs, null, 2));
