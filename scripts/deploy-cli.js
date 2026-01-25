#!/usr/bin/env node

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * PAXEER MARKETS - MULTICHAIN DEPLOYMENT CLI
 * ═══════════════════════════════════════════════════════════════════════════════
 * 
 * Interactive CLI tool for deploying contracts to multiple networks.
 * 
 * Usage:
 *   node scripts/deploy-cli.js
 *   node scripts/deploy-cli.js --network paxeer-network
 *   node scripts/deploy-cli.js --network sepolia --dry-run
 *   node scripts/deploy-cli.js --batch paxeer-network,base,arbitrum
 * 
 * Options:
 *   --network <name>    Deploy to specific network
 *   --batch <networks>  Deploy to multiple networks (comma-separated)
 *   --dry-run           Simulate deployment without executing
 *   --verify            Verify contracts after deployment
 *   --skip-confirm      Skip confirmation prompts
 *   --help              Show help
 */

const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════

const NETWORKS = {
  // Mainnets
  "paxeer-network": {
    chainId: 125,
    name: "Paxeer Network",
    explorer: "https://paxscan.paxeer.app",
    type: "mainnet",
    color: "\x1b[35m", // Magenta
  },
  "ethereum": {
    chainId: 1,
    name: "Ethereum Mainnet",
    explorer: "https://etherscan.io",
    type: "mainnet",
    color: "\x1b[34m", // Blue
  },
  "polygon": {
    chainId: 137,
    name: "Polygon",
    explorer: "https://polygonscan.com",
    type: "mainnet",
    color: "\x1b[35m",
  },
  "arbitrum": {
    chainId: 42161,
    name: "Arbitrum One",
    explorer: "https://arbiscan.io",
    type: "mainnet",
    color: "\x1b[36m", // Cyan
  },
  "optimism": {
    chainId: 10,
    name: "Optimism",
    explorer: "https://optimistic.etherscan.io",
    type: "mainnet",
    color: "\x1b[31m", // Red
  },
  "base": {
    chainId: 8453,
    name: "Base",
    explorer: "https://basescan.org",
    type: "mainnet",
    color: "\x1b[34m",
  },
  "bsc": {
    chainId: 56,
    name: "BNB Smart Chain",
    explorer: "https://bscscan.com",
    type: "mainnet",
    color: "\x1b[33m", // Yellow
  },
  "avalanche": {
    chainId: 43114,
    name: "Avalanche C-Chain",
    explorer: "https://snowtrace.io",
    type: "mainnet",
    color: "\x1b[31m",
  },
  
  // Testnets
  "paxeer-testnet": {
    chainId: 126,
    name: "Paxeer Testnet",
    explorer: "https://testnet.paxscan.paxeer.app",
    type: "testnet",
    color: "\x1b[35m",
  },
  "sepolia": {
    chainId: 11155111,
    name: "Sepolia",
    explorer: "https://sepolia.etherscan.io",
    type: "testnet",
    color: "\x1b[34m",
  },
  "mumbai": {
    chainId: 80001,
    name: "Polygon Mumbai",
    explorer: "https://mumbai.polygonscan.com",
    type: "testnet",
    color: "\x1b[35m",
  },
  "amoy": {
    chainId: 80002,
    name: "Polygon Amoy",
    explorer: "https://amoy.polygonscan.com",
    type: "testnet",
    color: "\x1b[35m",
  },
  "arbitrum-sepolia": {
    chainId: 421614,
    name: "Arbitrum Sepolia",
    explorer: "https://sepolia.arbiscan.io",
    type: "testnet",
    color: "\x1b[36m",
  },
  "optimism-sepolia": {
    chainId: 11155420,
    name: "Optimism Sepolia",
    explorer: "https://sepolia-optimism.etherscan.io",
    type: "testnet",
    color: "\x1b[31m",
  },
  "base-sepolia": {
    chainId: 84532,
    name: "Base Sepolia",
    explorer: "https://sepolia.basescan.org",
    type: "testnet",
    color: "\x1b[34m",
  },
  "bsc-testnet": {
    chainId: 97,
    name: "BSC Testnet",
    explorer: "https://testnet.bscscan.com",
    type: "testnet",
    color: "\x1b[33m",
  },
  "fuji": {
    chainId: 43113,
    name: "Avalanche Fuji",
    explorer: "https://testnet.snowtrace.io",
    type: "testnet",
    color: "\x1b[31m",
  },
};

const STABLECOINS = {
  "paxeer-network": {
    USDL: "0x7c69c84daAEe90B21eeCABDb8f0387897E9B7B37",
    USDT: "0x5dfE06Ae465a39c442c45ed273c523BaC2d1f6a8",
    USDC: "0xf8850b62AE017c55be7f571BBad840b4f3DA7D49",
  },
  // Add stablecoin addresses for other networks as needed
};

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const WHITE = "\x1b[37m";

const log = {
  info: (msg) => console.log(`${CYAN}ℹ${RESET} ${msg}`),
  success: (msg) => console.log(`${GREEN}✓${RESET} ${msg}`),
  warn: (msg) => console.log(`${YELLOW}⚠${RESET} ${msg}`),
  error: (msg) => console.log(`${RED}✗${RESET} ${msg}`),
  step: (num, msg) => console.log(`\n${CYAN}[${num}]${RESET} ${BOLD}${msg}${RESET}`),
  divider: () => console.log(`${DIM}${"─".repeat(70)}${RESET}`),
};

function banner() {
  console.log(`
${CYAN}╔═══════════════════════════════════════════════════════════════════════════╗
║                                                                           ║
║   ${BOLD}██████╗  █████╗ ██╗  ██╗███████╗███████╗██████╗${RESET}${CYAN}                        ║
║   ${BOLD}██╔══██╗██╔══██╗╚██╗██╔╝██╔════╝██╔════╝██╔══██╗${RESET}${CYAN}                       ║
║   ${BOLD}██████╔╝███████║ ╚███╔╝ █████╗  █████╗  ██████╔╝${RESET}${CYAN}                       ║
║   ${BOLD}██╔═══╝ ██╔══██║ ██╔██╗ ██╔══╝  ██╔══╝  ██╔══██╗${RESET}${CYAN}                       ║
║   ${BOLD}██║     ██║  ██║██╔╝ ██╗███████╗███████╗██║  ██║${RESET}${CYAN}                       ║
║   ${BOLD}╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝${RESET}${CYAN}                       ║
║                                                                           ║
║   ${WHITE}Multichain Deployment CLI${RESET}${CYAN}                                            ║
║   ${DIM}Deploy smart contracts to 20+ networks with ease${RESET}${CYAN}                      ║
║                                                                           ║
╚═══════════════════════════════════════════════════════════════════════════╝${RESET}
`);
}

async function prompt(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function confirm(message) {
  const answer = await prompt(`${YELLOW}?${RESET} ${message} (y/N): `);
  return answer.toLowerCase() === "y" || answer.toLowerCase() === "yes";
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    network: null,
    batch: [],
    dryRun: false,
    verify: false,
    skipConfirm: false,
    help: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--network":
      case "-n":
        options.network = args[++i];
        break;
      case "--batch":
      case "-b":
        options.batch = args[++i]?.split(",").map((n) => n.trim()) || [];
        break;
      case "--dry-run":
      case "-d":
        options.dryRun = true;
        break;
      case "--verify":
      case "-v":
        options.verify = true;
        break;
      case "--skip-confirm":
      case "-y":
        options.skipConfirm = true;
        break;
      case "--help":
      case "-h":
        options.help = true;
        break;
    }
  }

  return options;
}

function showHelp() {
  console.log(`
${BOLD}Usage:${RESET}
  node scripts/deploy-cli.js [options]

${BOLD}Options:${RESET}
  -n, --network <name>     Deploy to a specific network
  -b, --batch <networks>   Deploy to multiple networks (comma-separated)
  -d, --dry-run            Simulate deployment without executing
  -v, --verify             Verify contracts after deployment
  -y, --skip-confirm       Skip confirmation prompts
  -h, --help               Show this help message

${BOLD}Available Networks:${RESET}

  ${BOLD}Mainnets:${RESET}
${Object.entries(NETWORKS)
  .filter(([, v]) => v.type === "mainnet")
  .map(([k, v]) => `    ${v.color}●${RESET} ${k.padEnd(20)} (Chain ID: ${v.chainId})`)
  .join("\n")}

  ${BOLD}Testnets:${RESET}
${Object.entries(NETWORKS)
  .filter(([, v]) => v.type === "testnet")
  .map(([k, v]) => `    ${v.color}○${RESET} ${k.padEnd(20)} (Chain ID: ${v.chainId})`)
  .join("\n")}

${BOLD}Examples:${RESET}
  node scripts/deploy-cli.js                          # Interactive mode
  node scripts/deploy-cli.js --network sepolia        # Deploy to Sepolia
  node scripts/deploy-cli.js --network sepolia --dry-run  # Dry run
  node scripts/deploy-cli.js --batch sepolia,mumbai   # Multi-network deploy
`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// INTERACTIVE MENU
// ═══════════════════════════════════════════════════════════════════════════════

async function selectNetwork() {
  console.log(`\n${BOLD}Select a network:${RESET}\n`);

  const mainnets = Object.entries(NETWORKS).filter(([, v]) => v.type === "mainnet");
  const testnets = Object.entries(NETWORKS).filter(([, v]) => v.type === "testnet");

  console.log(`  ${BOLD}Mainnets:${RESET}`);
  mainnets.forEach(([key, net], i) => {
    console.log(`    ${net.color}${(i + 1).toString().padStart(2)}.${RESET} ${net.name} (${key})`);
  });

  console.log(`\n  ${BOLD}Testnets:${RESET}`);
  testnets.forEach(([key, net], i) => {
    const num = mainnets.length + i + 1;
    console.log(`    ${net.color}${num.toString().padStart(2)}.${RESET} ${net.name} (${key})`);
  });

  const allNetworks = [...mainnets, ...testnets];
  const answer = await prompt(`\n${CYAN}?${RESET} Enter number or network name: `);

  // Check if it's a number
  const num = parseInt(answer);
  if (!isNaN(num) && num >= 1 && num <= allNetworks.length) {
    return allNetworks[num - 1][0];
  }

  // Check if it's a network name
  if (NETWORKS[answer]) {
    return answer;
  }

  log.error(`Invalid selection: ${answer}`);
  return selectNetwork();
}

async function selectAction() {
  console.log(`\n${BOLD}Select an action:${RESET}\n`);
  console.log(`  ${CYAN}1.${RESET} Deploy to single network`);
  console.log(`  ${CYAN}2.${RESET} Deploy to multiple networks`);
  console.log(`  ${CYAN}3.${RESET} Verify existing deployment`);
  console.log(`  ${CYAN}4.${RESET} Check deployment status`);
  console.log(`  ${CYAN}5.${RESET} Exit`);

  const answer = await prompt(`\n${CYAN}?${RESET} Enter selection (1-5): `);
  return parseInt(answer);
}

// ═══════════════════════════════════════════════════════════════════════════════
// DEPLOYMENT
// ═══════════════════════════════════════════════════════════════════════════════

async function deployToNetwork(networkName, options = {}) {
  const network = NETWORKS[networkName];
  if (!network) {
    log.error(`Unknown network: ${networkName}`);
    return null;
  }

  log.divider();
  console.log(`\n${network.color}${BOLD}🚀 Deploying to ${network.name}${RESET}`);
  console.log(`   Chain ID: ${network.chainId}`);
  console.log(`   Explorer: ${network.explorer}`);
  log.divider();

  if (options.dryRun) {
    log.warn("DRY RUN MODE - No transactions will be executed");
  }

  try {
    // Get deployer info
    const [deployer] = await ethers.getSigners();
    const balance = await ethers.provider.getBalance(deployer.address);

    log.step(1, "Deployer Information");
    log.info(`Address: ${deployer.address}`);
    log.info(`Balance: ${ethers.formatEther(balance)} native tokens`);

    if (balance === 0n) {
      log.error("Deployer has no balance. Please fund the account.");
      return null;
    }

    const contracts = {};

    // Deploy EventEmitter
    log.step(2, "Deploying EventEmitter...");
    if (!options.dryRun) {
      const EventEmitter = await ethers.getContractFactory("EventEmitter");
      const eventEmitter = await EventEmitter.deploy();
      await eventEmitter.waitForDeployment();
      contracts.EventEmitter = await eventEmitter.getAddress();
      log.success(`EventEmitter: ${contracts.EventEmitter}`);
    } else {
      contracts.EventEmitter = "0x" + "0".repeat(40);
      log.info(`EventEmitter: ${contracts.EventEmitter} (simulated)`);
    }

    // Deploy PaxeerFactory
    log.step(3, "Deploying PaxeerFactory...");
    if (!options.dryRun) {
      const PaxeerFactory = await ethers.getContractFactory("PaxeerFactory");
      const paxeerFactory = await PaxeerFactory.deploy(contracts.EventEmitter);
      await paxeerFactory.waitForDeployment();
      contracts.PaxeerFactory = await paxeerFactory.getAddress();
      log.success(`PaxeerFactory: ${contracts.PaxeerFactory}`);
    } else {
      contracts.PaxeerFactory = "0x" + "1".repeat(40);
      log.info(`PaxeerFactory: ${contracts.PaxeerFactory} (simulated)`);
    }

    // Deploy FactoryManager
    log.step(4, "Deploying FactoryManager...");
    const treasury = process.env.TREASURY_ADDRESS || deployer.address;
    if (!options.dryRun) {
      const FactoryManager = await ethers.getContractFactory("FactoryManager");
      const factoryManager = await FactoryManager.deploy(contracts.PaxeerFactory, treasury);
      await factoryManager.waitForDeployment();
      contracts.FactoryManager = await factoryManager.getAddress();
      log.success(`FactoryManager: ${contracts.FactoryManager}`);
    } else {
      contracts.FactoryManager = "0x" + "2".repeat(40);
      log.info(`FactoryManager: ${contracts.FactoryManager} (simulated)`);
    }

    // Configure contracts
    log.step(5, "Configuring contracts...");
    if (!options.dryRun) {
      const eventEmitter = await ethers.getContractAt("EventEmitter", contracts.EventEmitter);
      const paxeerFactory = await ethers.getContractAt("PaxeerFactory", contracts.PaxeerFactory);

      await (await eventEmitter.setFactory(contracts.PaxeerFactory)).wait();
      log.success("Factory set in EventEmitter");

      await (await paxeerFactory.setManager(contracts.FactoryManager)).wait();
      log.success("Manager set in Factory");

      // Add collateral tokens if available
      const stablecoins = STABLECOINS[networkName];
      if (stablecoins) {
        const addresses = Object.values(stablecoins);
        await (await paxeerFactory.setAcceptedCollateralBatch(addresses)).wait();
        log.success(`Added ${addresses.length} stablecoin collateral tokens`);
      }
    } else {
      log.info("Configuration skipped (dry run)");
    }

    // Save deployment
    log.step(6, "Saving deployment info...");
    const deploymentInfo = {
      network: networkName,
      chainId: network.chainId,
      timestamp: new Date().toISOString(),
      deployer: deployer.address,
      contracts,
      dryRun: options.dryRun,
    };

    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const filename = `${networkName}-${Date.now()}.json`;
    const filepath = path.join(deploymentsDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));
    log.success(`Saved to deployments/${filename}`);

    // Summary
    log.divider();
    console.log(`\n${GREEN}${BOLD}✅ Deployment to ${network.name} complete!${RESET}\n`);
    console.log(`${BOLD}Contract Addresses:${RESET}`);
    Object.entries(contracts).forEach(([name, address]) => {
      console.log(`  ${name.padEnd(20)} ${address}`);
    });
    console.log(`\n${BOLD}Explorer:${RESET} ${network.explorer}`);
    log.divider();

    return contracts;
  } catch (error) {
    log.error(`Deployment failed: ${error.message}`);
    console.error(error);
    return null;
  }
}

async function batchDeploy(networks, options = {}) {
  console.log(`\n${BOLD}Batch Deployment to ${networks.length} networks${RESET}\n`);
  
  const results = {};
  
  for (const network of networks) {
    results[network] = await deployToNetwork(network, options);
    
    // Wait between deployments
    if (networks.indexOf(network) < networks.length - 1) {
      log.info("Waiting 5 seconds before next deployment...");
      await new Promise((r) => setTimeout(r, 5000));
    }
  }

  // Summary
  log.divider();
  console.log(`\n${BOLD}Batch Deployment Summary:${RESET}\n`);
  
  for (const [network, contracts] of Object.entries(results)) {
    const status = contracts ? `${GREEN}✓${RESET}` : `${RED}✗${RESET}`;
    console.log(`  ${status} ${network}`);
  }
  
  return results;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════════

async function main() {
  const options = parseArgs();

  if (options.help) {
    banner();
    showHelp();
    return;
  }

  banner();

  // Direct network deployment
  if (options.network) {
    if (!options.skipConfirm) {
      const confirmed = await confirm(
        `Deploy to ${NETWORKS[options.network]?.name || options.network}?`
      );
      if (!confirmed) {
        log.info("Deployment cancelled");
        return;
      }
    }
    await deployToNetwork(options.network, options);
    return;
  }

  // Batch deployment
  if (options.batch.length > 0) {
    if (!options.skipConfirm) {
      const confirmed = await confirm(
        `Deploy to ${options.batch.length} networks: ${options.batch.join(", ")}?`
      );
      if (!confirmed) {
        log.info("Deployment cancelled");
        return;
      }
    }
    await batchDeploy(options.batch, options);
    return;
  }

  // Interactive mode
  while (true) {
    const action = await selectAction();

    switch (action) {
      case 1: {
        const network = await selectNetwork();
        const confirmed = await confirm(`Deploy to ${NETWORKS[network].name}?`);
        if (confirmed) {
          await deployToNetwork(network, options);
        }
        break;
      }
      case 2: {
        const networksStr = await prompt(
          `${CYAN}?${RESET} Enter networks (comma-separated): `
        );
        const networks = networksStr.split(",").map((n) => n.trim());
        const confirmed = await confirm(`Deploy to ${networks.length} networks?`);
        if (confirmed) {
          await batchDeploy(networks, options);
        }
        break;
      }
      case 3: {
        log.info("Contract verification coming soon...");
        break;
      }
      case 4: {
        log.info("Deployment status check coming soon...");
        break;
      }
      case 5:
        log.info("Goodbye!");
        process.exit(0);
      default:
        log.error("Invalid selection");
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
