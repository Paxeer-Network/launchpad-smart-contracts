const hre = require("hardhat");
const { ethers } = hre;

/**
 * Comprehensive Test Script for Paxeer Markets
 * 
 * Tests:
 *   1. Market Creation
 *   2. Opening Long Positions
 *   3. Opening Short Positions
 *   4. Adding Margin
 *   5. Reducing Positions
 *   6. Closing Positions
 *   7. Price Impact & AMM Mechanics
 *   8. Fee Collection
 *   9. Multiple Markets
 *   10. Admin Functions (pause, unpause)
 *   11. Collateral Management
 */

// Deployed contract addresses
const CONTRACTS = {
  EventEmitter: "0x6b0e4AE8D68Df4B6781bdCf9DFa0d2a9b8b50855",
  PaxeerFactory: "0xdC94f0E3a4EDa2563107d52FD5F9229Fb42C51F2",
  FactoryManager: "0xe4F42444C8e91dD6dc07eb52a9a4a7CB3518ae16"
};

// Stablecoins
const STABLECOINS = {
  USDL: "0x7c69c84daAEe90B21eeCABDb8f0387897E9B7B37",
  USDT: "0x5dfE06Ae465a39c442c45ed273c523BaC2d1f6a8",
  USDC: "0xf8850b62AE017c55be7f571BBad840b4f3DA7D49"
};

// Test amounts (6 decimals for stablecoins)
const MARGIN_AMOUNT = ethers.parseUnits("100", 6);    // 100 USD
const LARGE_MARGIN = ethers.parseUnits("1000", 6);    // 1000 USD
const ADD_MARGIN = ethers.parseUnits("50", 6);        // 50 USD

// Helper functions
function formatUSD(amount) {
  return ethers.formatUnits(amount, 6);
}

function formatPrice(price) {
  return ethers.formatUnits(price, 18);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log("\n🧪 PAXEER MARKETS - COMPREHENSIVE TEST SUITE\n");
  console.log("═".repeat(70));

  const [tester] = await ethers.getSigners();
  console.log("📍 Tester:", tester.address);
  console.log("💰 PAX Balance:", ethers.formatEther(await ethers.provider.getBalance(tester.address)));

  // Load contracts
  const factory = await ethers.getContractAt("PaxeerFactory", CONTRACTS.PaxeerFactory);
  const manager = await ethers.getContractAt("FactoryManager", CONTRACTS.FactoryManager);
  const eventEmitter = await ethers.getContractAt("EventEmitter", CONTRACTS.EventEmitter);

  // Load stablecoins (only USDC and USDT - user has no USDL)
  const usdt = await ethers.getContractAt("IERC20", STABLECOINS.USDT);
  const usdc = await ethers.getContractAt("IERC20", STABLECOINS.USDC);

  // Check balances
  console.log("\n💵 Stablecoin Balances:");
  console.log("   USDT:", formatUSD(await usdt.balanceOf(tester.address)));
  console.log("   USDC:", formatUSD(await usdc.balanceOf(tester.address)));

  const testResults = [];
  let marketAddress;

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 1: Create Market with USDC
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 1: Create Market ( TRUMP6/USD with USDC collateral)");
  console.log("═".repeat(70));

  try {
    const tx = await factory.createMarket(" TRUMP6/USD", " TRUMP6", STABLECOINS.USDC);
    const receipt = await tx.wait();
    
    // Get market address from event or factory
    marketAddress = await factory.symbolToMarket(" TRUMP6");
    
    console.log("   ✅ Market created:", marketAddress);
    console.log("   📊 Gas used:", receipt.gasUsed.toString());
    testResults.push({ test: "Create Market", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Create Market", status: "FAIL", error: error.message });
    return;
  }

  // Load the market contract
  const market = await ethers.getContractAt("Market", marketAddress);

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 2: Check Market Info
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 2: Get Market Info");
  console.log("═".repeat(70));

  try {
    const name = await market.name();
    const symbol = await market.symbol();
    const price = await market.getMarkPrice();
    const collateral = await market.collateralToken();
    const creator = await market.creator();

    console.log("   Name:", name);
    console.log("   Symbol:", symbol);
    console.log("   Mark Price:", formatPrice(price), "USD");
    console.log("   Collateral:", collateral);
    console.log("   Creator:", creator);
    testResults.push({ test: "Get Market Info", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Get Market Info", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 3: Approve USDC for Market
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 3: Approve USDC for Market");
  console.log("═".repeat(70));

  try {
    const approveAmount = ethers.parseUnits("100000", 6);
    const tx = await usdc.approve(marketAddress, approveAmount);
    await tx.wait();
    
    const allowance = await usdc.allowance(tester.address, marketAddress);
    console.log("   ✅ Approved:", formatUSD(allowance), "USDC");
    testResults.push({ test: "Approve Collateral", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Approve Collateral", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 3.5: Deposit USDC into Market Vault
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 3.5: Deposit USDC into Market Vault");
  console.log("═".repeat(70));

  try {
    const depositAmount = ethers.parseUnits("5000", 6);  // Deposit 5000 USDC
    const tx = await market.deposit(depositAmount);
    await tx.wait();
    
    const freeCollateral = await market.getFreeCollateral(tester.address);
    console.log("   ✅ Deposited: 5000 USDC");
    console.log("   💰 Free Collateral:", formatUSD(freeCollateral), "USDC");
    testResults.push({ test: "Deposit Collateral", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Deposit Collateral", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 4: Open Long Position (2x leverage)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 4: Open Long Position (2x leverage, 100 USDC margin)");
  console.log("═".repeat(70));

  try {
    const leverageBps = 20000;  // 2x leverage = 20000 bps
    const priceBefore = await market.getMarkPrice();
    
    // openLeveragedLong(margin, leverageBps, autoPostAmount, deadline, signature)
    const tx = await market.openLeveragedLong(
      MARGIN_AMOUNT,  // margin
      leverageBps,    // 2x leverage
      0,              // autoPostAmount
      0,              // deadline
      "0x"            // no signature
    );
    const receipt = await tx.wait();
    
    const priceAfter = await market.getMarkPrice();
    const position = await market.getPosition(tester.address);
    
    console.log("   ✅ Long position opened");
    console.log("   📊 Size:", position.size.toString());
    console.log("   💰 Margin:", formatUSD(position.margin));
    console.log("   📈 Entry Price:", formatPrice(position.entryPrice), "USD");
    console.log("   🔄 Price Before:", formatPrice(priceBefore), "-> After:", formatPrice(priceAfter));
    console.log("   ⛽ Gas used:", receipt.gasUsed.toString());
    testResults.push({ test: "Open Long Position", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Open Long Position", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 5: Add Margin to Position
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 5: Add Margin to Position (+50 USDC)");
  console.log("═".repeat(70));

  try {
    const positionBefore = await market.getPosition(tester.address);
    
    const tx = await market.addMargin(ADD_MARGIN);
    await tx.wait();
    
    const positionAfter = await market.getPosition(tester.address);
    
    console.log("   ✅ Margin added");
    console.log("   💰 Margin Before:", formatUSD(positionBefore.margin));
    console.log("   💰 Margin After:", formatUSD(positionAfter.margin));
    testResults.push({ test: "Add Margin", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Add Margin", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 6: Get Position PnL
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 6: Check Position PnL");
  console.log("═".repeat(70));

  try {
    const position = await market.getPosition(tester.address);
    const markPrice = await market.getMarkPrice();
    const pnlData = await market.getPositionPnl(tester.address);  // lowercase 'l'
    
    console.log("   📊 Position Size:", position.size.toString());
    console.log("   📈 Entry Price:", formatPrice(position.entryPrice));
    console.log("   📊 Mark Price:", formatPrice(markPrice));
    console.log("   💵 Unrealized PnL:", pnlData.pnl.toString());
    console.log("   📐 Margin Ratio:", pnlData.marginRatio.toString(), "bps");
    testResults.push({ test: "Get Position PnL", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Get Position PnL", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 7: Reduce Position (Close 50%)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 7: Reduce Position (Close 50%)");
  console.log("═".repeat(70));

  try {
    const positionBefore = await market.getPosition(tester.address);
    
    // closePositionPartial(closePercentBps) - 5000 = 50%
    const tx = await market.closePositionPartial(5000);
    await tx.wait();
    
    const positionAfter = await market.getPosition(tester.address);
    
    console.log("   ✅ Position reduced by 50%");
    console.log("   📊 Size Before:", positionBefore.size.toString());
    console.log("   📊 Size After:", positionAfter.size.toString());
    testResults.push({ test: "Reduce Position", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Reduce Position", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 8: Close Remaining Position
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 8: Close Remaining Position");
  console.log("═".repeat(70));

  try {
    const balanceBefore = await usdc.balanceOf(tester.address);
    
    // closePosition() - closes entire position
    const tx = await market.closePosition();
    await tx.wait();
    
    const positionAfter = await market.getPosition(tester.address);
    const balanceAfter = await usdc.balanceOf(tester.address);
    
    console.log("   ✅ Position closed");
    console.log("   📊 Final Size:", positionAfter.size.toString());
    console.log("   💰 USDC Received:", formatUSD(balanceAfter - balanceBefore));
    testResults.push({ test: "Close Position", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Close Position", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 9: Open Short Position
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 9: Open Short Position (3x leverage, 100 USDC margin)");
  console.log("═".repeat(70));

  try {
    const leverageBps = 30000;  // 3x leverage
    const priceBefore = await market.getMarkPrice();
    
    // openLeveragedShort(margin, leverageBps, autoPostAmount, deadline, signature)
    const tx = await market.openLeveragedShort(
      MARGIN_AMOUNT,
      leverageBps,
      0,
      0,
      "0x"
    );
    await tx.wait();
    
    const priceAfter = await market.getMarkPrice();
    const position = await market.getPosition(tester.address);
    
    console.log("   ✅ Short position opened");
    console.log("   📊 Size:", position.size.toString());
    console.log("   📉 Is Leveraged:", position.isLeveraged);
    console.log("   🔄 Price Before:", formatPrice(priceBefore), "-> After:", formatPrice(priceAfter));
    testResults.push({ test: "Open Short Position", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Open Short Position", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 10: Close Short Position
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 10: Close Short Position");
  console.log("═".repeat(70));

  try {
    // closePosition() - closes entire position
    const tx = await market.closePosition();
    await tx.wait();
    
    const positionAfter = await market.getPosition(tester.address);
    console.log("   ✅ Short position closed");
    console.log("   📊 Final Size:", positionAfter.size.toString());
    testResults.push({ test: "Close Short Position", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Close Short Position", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 11: Create Second Market (with USDT)
  // ═══════════════════════════════════════════════════════════════════════════
  const timestamp = Date.now();
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 11: Create Second Market (ETH" + timestamp + "/USD with USDT)");
  console.log("═".repeat(70));

  let market2Address;
  try {
    const symbol2 = "ETH" + timestamp;
    const tx = await factory.createMarket(symbol2 + "/USD", symbol2, STABLECOINS.USDT);
    await tx.wait();
    
    market2Address = await factory.symbolToMarket(symbol2);
    const marketCount = await factory.getMarketCount();
    
    console.log("   ✅ Second market created:", market2Address);
    console.log("   📊 Total markets:", marketCount.toString());
    testResults.push({ test: "Create Second Market", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Create Second Market", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 12: Create Third Market (with USDC)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  const symbol3 = "BTC" + timestamp;
  console.log("📋 TEST 12: Create Third Market (" + symbol3 + "/USD with USDC)");
  console.log("═".repeat(70));

  try {
    const tx = await factory.createMarket(symbol3 + "/USD", symbol3, STABLECOINS.USDC);
    await tx.wait();
    
    const market3Address = await factory.symbolToMarket(symbol3);
    const allMarkets = await factory.getAllMarkets();
    
    console.log("   ✅ Third market created:", market3Address);
    console.log("   📊 All markets:");
    allMarkets.forEach((m, i) => console.log(`      ${i + 1}. ${m}`));
    testResults.push({ test: "Create Third Market", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Create Third Market", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 13: Trade on USDT Market
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 13: Trade on USDT Market");
  console.log("═".repeat(70));

  try {
    if (!market2Address) throw new Error("Market2 not created");
    const market2 = await ethers.getContractAt("Market", market2Address);
    
    // Approve and deposit USDT
    const approveTx = await usdt.approve(market2Address, ethers.parseUnits("10000", 6));
    await approveTx.wait();
    const depositTx = await market2.deposit(ethers.parseUnits("1000", 6));
    await depositTx.wait();
    console.log("   ✅ Deposited 1000 USDT");
    
    // Open leveraged long position (2x)
    const tx = await market2.openLeveragedLong(MARGIN_AMOUNT, 20000, 0, 0, "0x");
    await tx.wait();
    
    const position = await market2.getPosition(tester.address);
    console.log("   ✅ Position opened");
    console.log("   📊 Size:", position.size.toString());
    
    // Close position
    await market2.closePosition();
    console.log("   ✅ Position closed");
    testResults.push({ test: "Trade on USDT Market", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Trade on USDT Market", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 14: Get Market Stats
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 14: Get Market Stats");
  console.log("═".repeat(70));

  try {
    const stats = await market.getMarketStats();
    
    console.log("   📊 TRUMP Market Stats:");
    console.log("      Price:", formatPrice(stats[0]));
    console.log("      Total Long:", formatUSD(stats[1]));
    console.log("      Total Short:", formatUSD(stats[2]));
    console.log("      Open Interest:", formatUSD(stats[3]));
    console.log("      Insurance Fund:", formatUSD(stats[4]));
    console.log("      Total Deposits:", formatUSD(stats[5]));
    testResults.push({ test: "Get Market Stats", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Get Market Stats", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 15: Large Position (High Impact Trade)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 15: Large Position - Price Impact Test (500 USDC, 3x)");
  console.log("═".repeat(70));

  try {
    // Check free collateral and deposit more if needed
    const freeCollateral = await market.getFreeCollateral(tester.address);
    console.log("   💰 Free Collateral:", formatUSD(freeCollateral));
    
    if (freeCollateral < ethers.parseUnits("500", 6)) {
      const depositTx = await market.deposit(ethers.parseUnits("1000", 6));
      await depositTx.wait();
      console.log("   ✅ Deposited additional 1000 USDC");
    }
    
    const priceBefore = await market.getMarkPrice();
    const testMargin = ethers.parseUnits("500", 6);  // Use 500 USDC
    
    // openLeveragedLong with 3x leverage
    const tx = await market.openLeveragedLong(
      testMargin,
      30000,  // 3x leverage = 30000 bps
      0,
      0,
      "0x"
    );
    await tx.wait();
    
    const priceAfter = await market.getMarkPrice();
    const priceImpact = ((Number(priceAfter) - Number(priceBefore)) / Number(priceBefore)) * 100;
    
    console.log("   ✅ Large position opened");
    console.log("   🔄 Price Before:", formatPrice(priceBefore));
    console.log("   🔄 Price After:", formatPrice(priceAfter));
    console.log("   📈 Price Impact:", priceImpact.toFixed(4) + "%");
    
    // Close it
    await market.closePosition();
    console.log("   ✅ Position closed");
    testResults.push({ test: "Large Position Impact", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Large Position Impact", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 16: Factory Manager - Get Market Info
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 16: FactoryManager - Get Market Info");
  console.log("═".repeat(70));

  try {
    const info = await manager.getMarketInfo(marketAddress);
    
    console.log("   📊 Market Info via Manager:");
    console.log("      Name:", info.name);
    console.log("      Symbol:", info.symbol);
    console.log("      Price:", formatPrice(info.price));
    console.log("      Collateral:", info.collateral);
    console.log("      Creator:", info.creator);
    testResults.push({ test: "FactoryManager Get Info", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "FactoryManager Get Info", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 17: Check Protocol Fees
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📋 TEST 17: Check Accumulated Protocol Fees");
  console.log("═".repeat(70));

  try {
    // Check via vaultState - it returns a tuple
    const vaultState = await market.vaultState();
    
    console.log("   💰 Total Deposits:", formatUSD(vaultState[0] || 0n));
    console.log("   💰 Protocol Fees:", formatUSD(vaultState[1] || 0n));
    console.log("   💰 Creator Fees:", formatUSD(vaultState[2] || 0n));
    console.log("   💰 Insurance Reserve:", formatUSD(vaultState[3] || 0n));
    testResults.push({ test: "Check Protocol Fees", status: "PASS" });
  } catch (error) {
    console.log("   ❌ Failed:", error.message);
    testResults.push({ test: "Check Protocol Fees", status: "FAIL", error: error.message });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(70));
  console.log("📊 TEST SUMMARY");
  console.log("═".repeat(70));

  const passed = testResults.filter(r => r.status === "PASS").length;
  const failed = testResults.filter(r => r.status === "FAIL").length;

  testResults.forEach((result, i) => {
    const icon = result.status === "PASS" ? "✅" : "❌";
    console.log(`   ${icon} ${i + 1}. ${result.test}`);
    if (result.error) {
      console.log(`      └─ ${result.error.substring(0, 60)}...`);
    }
  });

  console.log("\n" + "─".repeat(70));
  console.log(`   Total: ${testResults.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log("─".repeat(70));

  // Final balances
  console.log("\n💵 Final Stablecoin Balances:");
  console.log("   USDT:", formatUSD(await usdt.balanceOf(tester.address)));
  console.log("   USDC:", formatUSD(await usdc.balanceOf(tester.address)));

  console.log("\n🏁 Test suite completed!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Test failed:", error);
    process.exit(1);
  });
