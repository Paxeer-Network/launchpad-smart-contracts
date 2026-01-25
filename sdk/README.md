# Paxeer Trading SDK

TypeScript SDK for Paxeer Markets - build, sign, and execute trading transactions.

## Installation

```bash
cd sdk
pnpm install
pnpm build
```

## Quick Start

### Initialize SDK

```typescript
import { PaxeerSDK, Collateral, parseUSD, formatUSD } from '@paxeer/trading-sdk';

// With private key (full access)
const sdk = PaxeerSDK.fromPrivateKey(process.env.PRIVATE_KEY!);

// Read-only mode
const readOnlySdk = PaxeerSDK.readOnly();
```

### Create a Market

```typescript
const { result, marketAddress, market } = await sdk.createMarket(
  'TRUMP/USD',
  'TRUMP',
  Collateral.USDC
);

console.log('Market created:', marketAddress);
```

### Trading Flow

```typescript
// 1. Get market client
const market = sdk.getMarket('0x...');

// 2. Approve collateral
await sdk.approveUSDC(market.address, '10000');

// 3. Deposit collateral
await market.deposit('1000'); // 1000 USDC

// 4. Open long position (2x leverage)
await market.openLong('100', 20000); // 100 USDC margin, 2x leverage

// 5. Check position
const position = await market.getPositionInfo(await sdk.getSignerAddress());
console.log('Size:', position.size.toString());
console.log('PnL:', formatUSD(position.unrealizedPnl));

// 6. Close position
await market.closePosition();

// 7. Withdraw
await market.withdraw('1000');
```

## API Reference

### PaxeerSDK

Main entry point for the SDK.

#### Initialization

```typescript
// From private key
const sdk = PaxeerSDK.fromPrivateKey(privateKey, config?);

// From ethers Signer
const sdk = PaxeerSDK.fromSigner(signer, config?);

// From ethers Provider (read-only)
const sdk = PaxeerSDK.fromProvider(provider, config?);

// Read-only with default config
const sdk = PaxeerSDK.readOnly(config?);
```

#### Market Discovery

```typescript
// Get all markets
const markets = await sdk.getAllMarkets();

// Get market by symbol
const market = await sdk.getMarketBySymbol('TRUMP');

// Get market info
const info = await sdk.getMarketInfo('0x...');

// Get all markets with info
const allInfo = await sdk.getAllMarketsInfo();
```

#### Token Operations

```typescript
// Get balances
const usdcBalance = await sdk.getUSDCBalance();
const usdtBalance = await sdk.getUSDTBalance();

// Approve tokens
await sdk.approveUSDC(spenderAddress, amount);
await sdk.approveUSDT(spenderAddress, amount);

// Check allowance
const allowance = await sdk.getAllowance(tokenAddress, spenderAddress);
```

#### Quick Trading

```typescript
// Deposit and open long in one call
const { deposit, position } = await sdk.depositAndOpenLong(
  marketAddress,
  '1000',  // deposit amount
  '100',   // margin
  20000    // 2x leverage
);

// Deposit and open short
const { deposit, position } = await sdk.depositAndOpenShort(
  marketAddress,
  '1000',
  '100',
  30000    // 3x leverage
);
```

### MarketClient

Client for interacting with individual markets.

#### Read Operations

```typescript
const market = sdk.getMarket('0x...');

// Market info
const name = await market.getName();
const symbol = await market.getSymbol();
const price = await market.getMarkPrice();
const stats = await market.getMarketStats();
const vault = await market.getVaultState();

// User data
const position = await market.getPosition(userAddress);
const positionInfo = await market.getPositionInfo(userAddress);
const pnl = await market.getPositionPnl(userAddress);
const freeCollateral = await market.getFreeCollateral(userAddress);
const balance = await market.getUserBalance(userAddress);
const isLiquidatable = await market.isLiquidatable(userAddress);
```

#### Write Operations

```typescript
// Collateral management
await market.deposit('1000');
await market.withdraw('500');

// Trading
await market.openLong('100', 20000);   // margin, leverageBps (2x)
await market.openShort('100', 30000);  // margin, leverageBps (3x)
await market.addMargin('50');
await market.closePosition();
await market.closePositionPartial(5000); // Close 50%

// Liquidation
await market.liquidate(userAddress);
```

#### Transaction Building (for backend signing)

```typescript
// Build unsigned transactions
const depositTx = market.buildDepositTx('1000');
const withdrawTx = market.buildWithdrawTx('500');
const openLongTx = market.buildOpenLongTx('100', 20000);
const openShortTx = market.buildOpenShortTx('100', 30000);
const addMarginTx = market.buildAddMarginTx('50');
const closeTx = market.buildClosePositionTx();
const closePartialTx = market.buildClosePositionPartialTx(5000);

// Sign and send
const signedTx = await sdk.signTransaction(depositTx);
const result = await sdk.broadcastSignedTransaction(signedTx);
```

### FactoryClient

Client for factory and admin operations.

```typescript
const factory = sdk.factory;

// Read operations
const marketCount = await factory.getMarketCount();
const allMarkets = await factory.getAllMarkets();
const marketAddress = await factory.getMarketBySymbol('TRUMP');
const isMarket = await factory.isMarket('0x...');
const marketInfo = await factory.getMarketInfo('0x...');
const marketStats = await factory.getMarketStats('0x...');

// Create market
const { result, marketAddress } = await factory.createMarket(
  'DOGE/USD',
  'DOGE',
  usdcAddress
);

// Admin operations (owner only)
await factory.pauseMarket(marketAddress, true);
await factory.setMarketFees(marketAddress, 30, 20); // protocol, creator bps
await factory.setMaxLeverage(marketAddress, 100000); // 10x
await factory.withdrawProtocolFees(marketAddress, recipient);
await factory.withdrawCreatorFees(marketAddress, recipient);
```

## Types

### Position

```typescript
interface Position {
  size: bigint;           // Position size (positive = long, negative = short)
  margin: bigint;         // Locked margin
  entryNotional: bigint;  // Entry notional value
  entryPrice: bigint;     // Entry price (18 decimals)
  leverageBps: bigint;    // Leverage in basis points
  lastUpdateTime: bigint; // Last update timestamp
  isLeveraged: boolean;   // Whether position is leveraged
}
```

### MarketStats

```typescript
interface MarketStats {
  markPrice: bigint;      // Current mark price
  totalLongSize: bigint;  // Total long positions
  totalShortSize: bigint; // Total short positions
  openInterestUsd: bigint;// Open interest in USD
  insuranceFund: bigint;  // Insurance fund balance
  totalDeposits: bigint;  // Total deposited collateral
}
```

### TransactionResult

```typescript
interface TransactionResult {
  hash: string;
  blockNumber?: number;
  gasUsed?: bigint;
  status: 'pending' | 'success' | 'failed';
  error?: string;
}
```

## Utilities

```typescript
import {
  parseUSD,              // Parse USD string to 6 decimal bigint
  formatUSD,             // Format 6 decimal bigint to USD string
  formatPrice,           // Format 18 decimal price
  multiplierToLeverageBps, // Convert 2x to 20000 bps
  leverageToMultiplier,  // Convert 20000 bps to 2x
  calculateFees,         // Calculate trading fees
  getDeadline,           // Get deadline timestamp
  validateAddress,       // Validate Ethereum address
  retry                  // Retry function with backoff
} from '@paxeer/trading-sdk';

// Examples
const margin = parseUSD('100');        // 100000000n (100 USDC)
const usd = formatUSD(100000000n);     // "100.0"
const leverage = multiplierToLeverageBps(2); // 20000
```

## Configuration

### Custom Network

```typescript
import { PaxeerSDK, createConfig } from '@paxeer/trading-sdk';

const config = createConfig({
  network: {
    chainId: 125,
    rpcUrl: 'https://your-rpc-url.com',
    name: 'Custom Network'
  },
  contracts: {
    factory: '0x...',
    factoryManager: '0x...',
    eventEmitter: '0x...',
    stablecoins: {
      USDC: '0x...',
      USDT: '0x...'
    }
  }
});

const sdk = PaxeerSDK.fromPrivateKey(privateKey, config);
```

## Backend Integration Example

```typescript
import { PaxeerSDK, parseUSD } from '@paxeer/trading-sdk';
import express from 'express';

const app = express();
const sdk = PaxeerSDK.fromPrivateKey(process.env.BACKEND_PRIVATE_KEY!);

// Build transaction for frontend to sign
app.post('/api/build-tx/open-long', async (req, res) => {
  const { marketAddress, margin, leverage } = req.body;
  
  const market = sdk.getMarket(marketAddress);
  const tx = market.buildOpenLongTx(margin, leverage);
  
  // Add gas estimation
  const gasLimit = await sdk.estimateGas(tx);
  const gasPrice = await sdk.getGasPrice();
  
  res.json({
    ...tx,
    gasLimit: gasLimit.toString(),
    maxFeePerGas: gasPrice.maxFeePerGas?.toString()
  });
});

// Execute signed transaction from frontend
app.post('/api/execute', async (req, res) => {
  const { signedTx } = req.body;
  
  const result = await sdk.broadcastSignedTransaction(signedTx);
  res.json(result);
});

// Get user position
app.get('/api/position/:market/:user', async (req, res) => {
  const { market, user } = req.params;
  
  const marketClient = sdk.getMarket(market);
  const position = await marketClient.getPositionInfo(user);
  
  res.json({
    size: position.size.toString(),
    margin: formatUSD(position.margin),
    pnl: formatUSD(position.unrealizedPnl),
    isLong: position.isLong
  });
});
```

## Constants

```typescript
import { TRADING_CONSTANTS } from '@paxeer/trading-sdk';

TRADING_CONSTANTS.BPS              // 10000n
TRADING_CONSTANTS.ONE              // 10^18
TRADING_CONSTANTS.STABLECOIN_DECIMALS // 6
TRADING_CONSTANTS.MIN_MARGIN       // 10 USD
TRADING_CONSTANTS.MAX_LEVERAGE_BPS // 100000 (10x)
TRADING_CONSTANTS.MIN_LEVERAGE_BPS // 10000 (1x)
```

## License

MIT
