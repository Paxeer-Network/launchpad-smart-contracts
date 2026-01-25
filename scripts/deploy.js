const hre = require("hardhat");
const { ethers } = hre;
const fs = require("fs");
const path = require("path");

/**
 * Deploy the Paxeer Markets System
 * 
 * Deploys:
 *   1. EventEmitter - Centralized event logging
 *   2. PaxeerFactory - Creates VirtualMarkets and maintains ledger
 *   3. FactoryManager - Admin functions for markets
 * 
 * Configured Stablecoins (6 decimals):
 *   - USD Ledger (USDL): 0x7c69c84daAEe90B21eeCABDb8f0387897E9B7B37
 *   - Tether USD (USDT): 0x5dfE06Ae465a39c442c45ed273c523BaC2d1f6a8
 *   - USD Coin (USDC):   0xf8850b62AE017c55be7f571BBad840b4f3DA7D49
 * 
 * Usage:
 *   npx hardhat run scripts/deploy-markets.js --network paxeer-network
 */

// ═══════════════════════════════════════════════════════════════════════════
// STABLECOIN CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const STABLECOINS = {
  USDL: {
    name: "USD Ledger",
    symbol: "USDL",
    decimals: 6,
    address: "0x7c69c84daAEe90B21eeCABDb8f0387897E9B7B37"
  },
  USDT: {
    name: "Tether USD",
    symbol: "USDT",
    decimals: 6,
    address: "0x5dfE06Ae465a39c442c45ed273c523BaC2d1f6a8"
  },
  USDC: {
    name: "USD Coin",
    symbol: "USDC",
    decimals: 6,
    address: "0xf8850b62AE017c55be7f571BBad840b4f3DA7D49"
  }
};

async function main() {
  console.log("\n🚀 Deploying Paxeer Markets System (Modular Architecture)\n");
  console.log("═".repeat(70));

  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("📍 Deployer:", deployer.address);
  console.log("🌐 Network:", network.name || "paxeer", "(chainId:", network.chainId.toString() + ")");
  console.log("💰 Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "PAX");
  console.log("═".repeat(70));

  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  
  console.log("\n📋 Configuration:");
  console.log("   Treasury:", treasury);
  console.log("\n   Stablecoins (6 decimals):");
  Object.values(STABLECOINS).forEach(coin => {
    console.log(`   - ${coin.name} (${coin.symbol}): ${coin.address}`);
  });

  // Track deployed contracts
  const contracts = {};

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. Deploy EventEmitter
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n📦 Step 1: Deploying EventEmitter...");
  
  const EventEmitter = await ethers.getContractFactory("EventEmitter");
  const eventEmitter = await EventEmitter.deploy();
  await eventEmitter.waitForDeployment();
  contracts.EventEmitter = await eventEmitter.getAddress();
  
  console.log("   ✅ EventEmitter:", contracts.EventEmitter);

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. Deploy PaxeerFactory
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n📦 Step 2: Deploying PaxeerFactory...");
  
  const PaxeerFactory = await ethers.getContractFactory("PaxeerFactory");
  const paxeerFactory = await PaxeerFactory.deploy(contracts.EventEmitter);
  await paxeerFactory.waitForDeployment();
  contracts.PaxeerFactory = await paxeerFactory.getAddress();
  
  console.log("   ✅ PaxeerFactory:", contracts.PaxeerFactory);

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. Deploy FactoryManager
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n📦 Step 3: Deploying FactoryManager...");
  
  const FactoryManager = await ethers.getContractFactory("FactoryManager");
  const factoryManager = await FactoryManager.deploy(contracts.PaxeerFactory, treasury);
  await factoryManager.waitForDeployment();
  contracts.FactoryManager = await factoryManager.getAddress();
  
  console.log("   ✅ FactoryManager:", contracts.FactoryManager);

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. Configure EventEmitter
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n⚙️  Step 4: Configuring EventEmitter...");
  
  const setFactoryTx = await eventEmitter.setFactory(contracts.PaxeerFactory);
  await setFactoryTx.wait();
  console.log("   ✅ Factory set in EventEmitter");

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. Set Manager in Factory
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n⚙️  Step 5: Setting Manager in Factory...");
  
  const setManagerTx = await paxeerFactory.setManager(contracts.FactoryManager);
  await setManagerTx.wait();
  console.log("   ✅ Manager set in Factory");

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. Add Accepted Collateral Tokens
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n⚙️  Step 6: Adding accepted stablecoin collateral...");
  
  const collateralAddresses = Object.values(STABLECOINS).map(c => c.address);
  const addCollateralTx = await paxeerFactory.setAcceptedCollateralBatch(collateralAddresses);
  await addCollateralTx.wait();
  
  console.log("   ✅ Added 3 stablecoin collateral tokens:");
  Object.values(STABLECOINS).forEach(coin => {
    console.log(`      - ${coin.symbol}: ${coin.address}`);
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. Verify Configuration
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n🔍 Step 7: Verifying configuration...");
  
  const factoryInEmitter = await eventEmitter.factory();
  const managerInFactory = await paxeerFactory.manager();
  
  console.log("   Factory in EventEmitter:", factoryInEmitter === contracts.PaxeerFactory ? "✅" : "❌");
  console.log("   Manager in Factory:", managerInFactory === contracts.FactoryManager ? "✅" : "❌");
  
  // Verify collateral acceptance
  console.log("\n   Collateral acceptance:");
  for (const coin of Object.values(STABLECOINS)) {
    const accepted = await paxeerFactory.acceptedCollateral(coin.address);
    console.log(`   ${coin.symbol}: ${accepted ? "✅" : "❌"}`);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. Save Deployment Info
  // ═══════════════════════════════════════════════════════════════════════════
  const deploymentInfo = {
    network: network.name || "paxeer",
    chainId: Number(network.chainId),
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    treasury: treasury,
    contracts: contracts,
    stablecoins: STABLECOINS,
    ammConfig: {
      baseReserve: "1000000000000000000000000000",
      quoteReserve: "10000000000000000000000",
      initialPrice: "0.00001",
      initialMarketCap: "10000"
    }
  };

  const outputPath = path.join(__dirname, "..", "paxeer-deployment.json");
  fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2));
  console.log("\n💾 Deployment info saved to paxeer-deployment.json");

  // ═══════════════════════════════════════════════════════════════════════════
  // Summary
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("🎉 PAXEER MARKETS DEPLOYMENT COMPLETE");
  console.log("═".repeat(70));
  
  console.log("\n📋 Contract Addresses:");
  console.log("   EventEmitter:    ", contracts.EventEmitter);
  console.log("   PaxeerFactory:   ", contracts.PaxeerFactory);
  console.log("   FactoryManager:  ", contracts.FactoryManager);
  
  console.log("\n💵 Accepted Stablecoins (6 decimals):");
  Object.values(STABLECOINS).forEach(coin => {
    console.log(`   ${coin.symbol.padEnd(5)} ${coin.address}`);
  });
  
  console.log("\n📊 AMM Configuration:");
  console.log("   Base Reserve:  1,000,000,000 tokens");
  console.log("   Quote Reserve: 10,000 USD");
  console.log("   Initial Price: $0.00001 per token");

  console.log("\n📝 Example: Create a market:");
  console.log(`   const factory = await ethers.getContractAt("PaxeerFactory", "${contracts.PaxeerFactory}");`);
  console.log(`   await factory.createMarket("TRUMP/USD", "TRUMP", "${STABLECOINS.USDL.address}");`);
  console.log("\n");

  return contracts;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
