## Architecture for Paxeer Markets

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      PAXEER MARKETS V2 ARCHITECTURE                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         MarketFactory                                │   │
│  │  - Deploys markets                                                   │   │
│  │  - Tracks valid markets                                              │   │
│  │  - Admin controls (pause, fees)                                      │   │
│  └──────────────────────────────────┬──────────────────────────────────┘   │
│                                     │ deploys                              │
│                                     ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         Market (per market)                          │   │
│  │  - Minimal coordinator                                               │   │
│  │  - Routes to specialized modules                                     │   │
│  │  - Holds no complex logic                                            │   │
│  └───────────┬─────────────┬─────────────┬─────────────┬───────────────┘   │
│              │             │             │             │                    │
│              ▼             ▼             ▼             ▼                    │
│  ┌───────────────┐ ┌─────────────┐ ┌───────────┐ ┌──────────────┐          │
│  │  PricingEngine│ │ PositionMgr │ │   Vault   │ │ Liquidator   │          │
│  │  (library)    │ │ (library)   │ │ (library) │ │ (library)    │          │
│  │               │ │             │ │           │ │              │          │
│  │ - vAMM math   │ │ - Open/close│ │ - Deposit │ │ - canLiq?    │          │
│  │ - Price impact│ │ - PnL calc  │ │ - Withdraw│ │ - Execute    │          │
│  │ - getMarkPrice│ │ - Margin    │ │ - Lock    │ │ - Rewards    │          │
│  └───────────────┘ └─────────────┘ └───────────┘ └──────────────┘          │
│                                                                             │
│  SHARED SINGLETONS (one instance, all markets use)                         │
│  ┌───────────────┐ ┌─────────────┐ ┌───────────┐ ┌──────────────┐          │
│  │ EventEmitter  │ │ FeeManager  │ │ Insurance │ │  OrderBook   │          │
│  │ (indexing)    │ │ (fee splits)│ │   Fund    │ │ (limit/stop) │          │
│  └───────────────┘ └─────────────┘ └───────────┘ └──────────────┘          │
│                                                                             │
│  ROUTER (user-facing, upgradeable)                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         MarketRouter                                 │   │
│  │  - Multicall batching                                                │   │
│  │  - Slippage protection                                               │   │
│  │  - Deadline enforcement                                              │   │
│  │  - Cross-market operations                                           │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Contract Breakdown

### 1. **Core (Immutable after launch)**

| Contract | Responsibility |
|----------|----------------|
| `Market.sol` | Minimal state holder, routes to libraries |
| `MarketFactory.sol` | Deploys markets, registry |

### 2. **Libraries (Stateless logic, shared code)**

| Library | Responsibility |
|---------|----------------|
| `PricingEngine.sol` | vAMM math, price calculations, slippage |
| `PositionManager.sol` | Open/close positions, PnL, margin math |
| `VaultLib.sol` | Deposit/withdraw/lock collateral |
| `LiquidationEngine.sol` | Health checks, liquidation execution |

### 3. **Singletons (Shared across all markets)**

| Contract | Responsibility |
|----------|----------------|
| `EventEmitter.sol` | Centralized indexing  |
| `FeeManager.sol` | Fee distribution (protocol, creator, insurance) |
| `InsuranceFund.sol` | Socialized loss coverage, bad debt tracking |
| `OrderBook.sol` | Limit orders, stop-loss, take-profit |

### 4. **Periphery (Upgradeable)**

| Contract | Responsibility |
|----------|----------------|
| `MarketRouter.sol` | User-facing with slippage, deadlines, multicall |
| `Quoter.sol` | Simulate trades without state changes |
| `Multicall.sol` | Batch multiple operations |

---

## Benefits of This Architecture

| Benefit | Explanation |
|---------|-------------|
| **Auditability** | Each module is small (~100-200 lines), focused |
| **Upgradability** | Router can be upgraded; core stays immutable |
| **Gas Efficiency** | Libraries are inlined at compile time |
| **Testability** | Test each module in isolation |
| **Extensibility** | Add OrderBook without touching Market.sol |
| **Risk Isolation** | Bug in FeeManager doesn't affect positions |


# Trading Guide

Complete guide to position types, leverage, margins, and liquidation mechanics.

---

## Position Types Overview

| Type | Leverage | Collateral | Liquidation Risk | Use Case |
|------|----------|------------|------------------|----------|
| Cash Long | 1x | 100% of notional | None | Safe bullish bet |
| Cash Short | 1x | 100% of notional | None | Safe bearish bet |
| Leveraged Long | Up to 4x | 25% of notional | Yes | Amplified bullish bet |

---

## Cash Long Position (No Leverage)

A simple long position where you bet on price going up.

### Mechanics
- **Collateral Required:** 100% of notional value
- **Leverage:** 1x (no leverage)
- **Liquidation Risk:** None
- **Max Loss:** Limited to your position size

### Example

```
Initial State:
  - Price: $0.00001
  - You have: 1000 CUSD deposited

Open Position:
  - Notional: $100
  - Collateral locked: 100 CUSD
  - Tokens received: ~10M tokens (virtual)
  - Entry price: ~$0.0000101 (includes slippage)

Price moves to $0.000012 (+20%):
  - Position value: $120
  - Unrealized PnL: +$20 (+20%)

Close Position:
  - Receive: 100 CUSD + 20 CUSD profit - 0.2% fee
  - Net profit: ~$19.76
```

### Code

```javascript
// Deposit collateral first
await market.deposit(parseUnits("1000", 18));

// Open cash long with $100 notional
await market.openCashLong(parseUnits("100", 18));

// Check position
const position = await market.positions(userAddress);
console.log("Size:", formatUnits(position.size, 18), "tokens");
console.log("Entry:", formatUnits(position.entryPrice, 18), "USD");

// Close when ready
await market.closePosition();
```

---

## Cash Short Position (Cash-Covered)

A short position where you bet on price going down. Requires 100% collateral of notional value.

### Mechanics
- **Collateral Required:** 100% of notional value
- **Leverage:** 1x (no leverage)
- **Liquidation Risk:** None
- **Max Loss:** Limited to your collateral (if price doubles)

### Example

```
Initial State:
  - Price: $0.00001
  - You have: 1000 CUSD deposited

Open Position:
  - Collateral: $500 (= notional value)
  - Short size: ~50M tokens (virtual)
  - Entry price: ~$0.0000095 (includes slippage)

Price moves to $0.000008 (-20%):
  - Position value: $400
  - Unrealized PnL: +$100 (+20% of notional)

Close Position:
  - Receive: 500 CUSD + 100 CUSD profit - 0.2% fee
  - Net profit: ~$99
```

### Code

```javascript
// Deposit collateral first
await market.deposit(parseUnits("1000", 18));

// Open cash short with $500 collateral (= $500 notional)
await market.openCashShort(parseUnits("500", 18));

// Check position (size is negative for shorts)
const position = await market.positions(userAddress);
console.log("Size:", formatUnits(position.size, 18), "tokens"); // Negative

// Close when ready
await market.closePosition();
```

---

## Leveraged Long Position

A long position with leverage, amplifying both gains and losses.

### Mechanics
- **Collateral Required:** Minimum 25% of notional (upfront margin)
- **Leverage:** Up to 4x (limited by 25% upfront requirement)
- **Liquidation Risk:** Yes, at 10% margin ratio
- **Max Loss:** Your entire margin

### Leverage Calculation

```
Notional = Margin × Leverage
Margin = Notional / Leverage

For 4x leverage with $125 margin:
  Notional = $125 × 4 = $500
  Required upfront = 25% of $500 = $125 ✓

For 5x leverage with $100 margin:
  Notional = $100 × 5 = $500
  Required upfront = 25% of $500 = $125
  Provided = $100 ✗ (fails 25% check)
```

### Example

```
Initial State:
  - Price: $0.00001
  - You have: 500 CUSD deposited

Open Position:
  - Margin: $125 (25% of notional)
  - Leverage: 4x
  - Notional: $500
  - Tokens: ~48M (virtual)
  - Entry price: ~$0.0000104

Price moves to $0.000011 (+10%):
  - Position value: $550
  - Unrealized PnL: +$50
  - ROI on margin: +40% (4x amplified)

Price moves to $0.000009 (-10%):
  - Position value: $450
  - Unrealized PnL: -$50
  - ROI on margin: -40% (4x amplified)
  - Margin ratio: 15% (still safe)

Liquidation threshold:
  - Margin ratio < 10%
  - Price drop of ~22.5% from entry triggers liquidation
```

### Code

```javascript
// Deposit collateral first
await market.deposit(parseUnits("500", 18));

// Open leveraged long
const margin = parseUnits("125", 18);  // $125 margin
const leverageBps = 40000n;            // 4x leverage (4 * 10000)
const autoPostAmount = 0n;             // No auto-post
const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
const signature = "0x";                // Empty signature

await market.openLeveragedLong(
  margin,
  leverageBps,
  autoPostAmount,
  deadline,
  signature
);

// Check position
const position = await market.positions(userAddress);
console.log("Size:", formatUnits(position.size, 18), "tokens");
console.log("Leverage:", Number(position.leverageBps) / 10000, "x");
console.log("Is Leveraged:", position.isLeveraged);
```

---

## Margin Management

### Adding Margin

Increase your margin to reduce liquidation risk.

```javascript
await market.addMargin(parseUnits("50", 18)); // Add $50 margin
```

### Removing Margin

Withdraw excess margin (if above maintenance requirement).

```javascript
await market.removeMargin(parseUnits("25", 18)); // Remove $25
```

---

## Liquidation

### When Does Liquidation Occur?

A leveraged position is liquidated when:

```
Margin Ratio = Current Margin / Position Value < 10%

Current Margin = Initial Margin + Unrealized PnL
Position Value = Position Size × Current Price
```

### Liquidation Process

1. Anyone can call `liquidate(traderAddress)`
2. Position is forcefully closed
3. Remaining margin is distributed:
   - 5% to liquidator as reward
   - Rest to insurance fund (if positive) or covered by insurance (if negative)

### Checking Liquidation Status

```javascript
const isLiquidatable = await market.isLiquidatable(traderAddress);

if (isLiquidatable) {
  // Liquidate and earn 5% reward
  await market.liquidate(traderAddress);
}
```

### Avoiding Liquidation

1. **Use lower leverage** - 2x instead of 4x
2. **Set up auto-post** - Pre-authorize margin additions
3. **Monitor your position** - Watch margin ratio
4. **Add margin early** - When margin ratio drops below 20%

---

## Auto-Post Margin

Pre-authorize the contract to add margin from your deposited collateral when needed.

### How It Works

1. User signs EIP-712 message authorizing max amount and deadline
2. When margin ratio drops, keepers can call `tryAutoPostMargin()`
3. Contract adds margin from user's free collateral
4. Prevents liquidation automatically

### Setting Up Auto-Post (Future Implementation)

```javascript
// Sign authorization
const domain = {
  name: marketName,
  version: "1",
  chainId: 229,
  verifyingContract: marketAddress,
};

const types = {
  AutoPostAuth: [
    { name: "user", type: "address" },
    { name: "maxAmount", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
};

const value = {
  user: userAddress,
  maxAmount: parseUnits("100", 18),
  deadline: Math.floor(Date.now() / 1000) + 86400 * 30, // 30 days
};

const signature = await signer._signTypedData(domain, types, value);

// Open position with auto-post
await market.openLeveragedLong(
  margin,
  leverageBps,
  parseUnits("100", 18), // Auto-post up to $100
  deadline,
  signature
);
```

---

## Fee Structure

| Fee Type | Rate | When Charged | Recipient |
|----------|------|--------------|-----------|
| Trading Fee | 0.1% | Open & Close | Protocol Treasury |
| Insurance Fee | 0.1% | Open & Close | Market Insurance Fund |
| **Total** | **0.2%** | | |

### Fee Calculation

```
Notional = $1000
Trading Fee = $1000 × 0.001 = $1
Insurance Fee = $1000 × 0.001 = $1
Total Fee = $2

You receive: $1000 - $2 = $998 worth of position
```

---

## PnL Calculation

### Long Position

```
Unrealized PnL = (Current Price - Entry Price) × Position Size
                = (Current Value - Entry Value)

Example:
  Entry: 10M tokens at $0.00001 = $100 value
  Current: Price at $0.000012
  Current Value = 10M × $0.000012 = $120
  PnL = $120 - $100 = +$20
```

### Short Position

```
Unrealized PnL = (Entry Price - Current Price) × Position Size
                = (Entry Value - Current Value)

Example:
  Entry: -50M tokens at $0.00001 = $500 value
  Current: Price at $0.000008
  Current Value = 50M × $0.000008 = $400
  PnL = $500 - $400 = +$100
```

---

## Risk Management Tips

1. **Start with cash positions** - No liquidation risk
2. **Use modest leverage** - 2x is safer than 4x
3. **Keep free collateral** - For adding margin if needed
4. **Set stop-losses mentally** - Close before liquidation
5. **Understand slippage** - Large trades move price significantly
6. **Watch the insurance fund** - Indicates market health
7. **Diversify across markets** - Don't put all in one position
