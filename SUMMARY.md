# Monetary Policy Summary

## Mechanism
The protocol attempts to maintain a peg of 1 sUSD = $1.00 through elastic supply.

### Expansion (Price > $1.01)
When demand is high, the protocol increases supply to lower the price.
- **Action**: Mint new sUSD.
- **Distribution**: Currently sent to the Treasury (Owner). In a full implementation (like Tomb/Basis), this would be distributed to Share stakers.
- **Limit**: Capped at 5% expansion per epoch to prevent hyperinflation.

### Contraction (Price < $0.99)
When demand is low, the protocol incentivizes users to burn sUSD in exchange for Bonds.
- **Action**: User burns sUSD -> Receives Bond.
- **Incentive**: Bonds are sold at an effective discount (1 sUSD buys > 1 Bond if Price < 1, or 1 sUSD buys 1 Bond but redeemed later? *Implementation Note*: In this simplified version, Bond Price = Oracle Price. If Price is $0.80, 1 sUSD buys 1.25 Bonds. When Price returns to $1.00, 1.25 Bonds = 1.25 sUSD. Profit = $0.25).

### Redemption (Price > $1.00)
- **Action**: User burns Bond -> Receives sUSD.
- **Condition**: Only allowed when Price > $1.00 (or slightly above peg).
- **Priority**: FIFO or pro-rata (standard ERC20 transfers).

## Trade-offs

### Pros
- **Capital Efficiency**: No collateral required (unlike DAI).
- **Decentralization**: Fully algorithmic, no central bank (if DAO controlled).

### Cons
- **Confidence Dependent**: The value of Bonds depends entirely on the expectation that Price will return to $1.00. If confidence is lost, the system collapses (Death Spiral).
- **Volatility**: Can experience high volatility during contraction phases.
- **Oracle Dependence**: Highly sensitive to oracle manipulation.

## Conclusion
This system demonstrates the core mechanics of seigniorage shares style stablecoins. While capital efficient, it requires robust incentives and market confidence to maintain the peg.
