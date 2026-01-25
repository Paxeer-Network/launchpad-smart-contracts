# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Multi-network deployment support (20+ networks)
- Foundry integration and configuration
- CLI-based multichain deployment tool
- GitHub Actions CI/CD workflows
- IDE tooling configurations (VSCode, Solhint, Prettier)
- Comprehensive documentation

### Changed
- Refactored deployment scripts for modular architecture
- Updated hardhat configuration to TypeScript

### Security
- Added security scanning in CI pipeline
- Implemented Slither static analysis

---

## [2.0.0] - 2025-01-25

### Added
- **PaxeerFactory**: New modular factory for creating virtual markets
- **FactoryManager**: Separated admin functions from factory
- **EventEmitter**: Centralized event logging for indexers
- **VirtualMarket**: AMM-based prediction markets with fixed curves
- Multi-collateral support (USDL, USDT, USDC)
- Protocol fee system with treasury integration
- Liquidity provider incentives

### Changed
- Complete architecture redesign for modularity
- Upgraded to Solidity 0.8.20
- Moved from single factory to factory + manager pattern
- Standardized on 6-decimal stablecoins

### Removed
- Legacy MarketFactory contract
- Deprecated deployment scripts

### Security
- Reentrancy guards on all state-changing functions
- Access control with owner/manager separation
- Slippage protection on trades

---

## [1.0.0] - 2024-12-01

### Added
- Initial release of Market Launcher
- Basic MarketFactory contract
- VirtualMarket with constant product AMM
- Single collateral token support
- Basic event emissions

### Security
- OpenZeppelin ReentrancyGuard integration
- SafeERC20 for token transfers

---

## Version History Summary

| Version | Date | Highlights |
|---------|------|------------|
| 2.0.0 | 2025-01-25 | Modular architecture, multi-collateral |
| 1.0.0 | 2024-12-01 | Initial release |

---

## Upgrade Guide

### Migrating from 1.x to 2.x

#### Breaking Changes

1. **Factory Contract Change**
   ```solidity
   // Old (1.x)
   MarketFactory factory = MarketFactory(factoryAddress);
   factory.createMarket(name, symbol, collateral);
   
   // New (2.x)
   PaxeerFactory factory = PaxeerFactory(factoryAddress);
   factory.createMarket(name, symbol, collateral);
   ```

2. **Admin Functions Moved**
   ```solidity
   // Old (1.x) - on MarketFactory
   factory.setProtocolFee(newFee);
   
   // New (2.x) - on FactoryManager
   FactoryManager manager = FactoryManager(managerAddress);
   manager.setProtocolFee(newFee);
   ```

3. **Event Structure Changes**
   - All events now go through `EventEmitter`
   - New indexed parameters for efficient filtering

#### Migration Steps

1. Deploy new contracts (EventEmitter, PaxeerFactory, FactoryManager)
2. Migrate existing market data (if needed)
3. Update frontend to use new ABIs
4. Update indexer event subscriptions

---

## Links

- [GitHub Releases](https://github.com/paxeer/smart-contracts/releases)
- [Documentation](https://docs.paxeer.app)
- [Migration Guide](https://docs.paxeer.app/migration)
