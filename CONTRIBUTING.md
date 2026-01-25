# Contributing to Paxeer Markets

Thank you for your interest in contributing to Paxeer Markets! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Security](#security)

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct:

- Be respectful and inclusive
- Focus on constructive feedback
- Accept criticism gracefully
- Prioritize what's best for the community

## Getting Started

### Prerequisites

- **Node.js** >= 18.0.0
- **pnpm** >= 8.0.0 (recommended) or npm/yarn
- **Git** >= 2.30.0
- **Foundry** (optional, for Foundry tests)

### Fork and Clone

1. Fork the repository on GitHub
2. Clone your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/smart-contracts.git
   cd smart-contracts
   ```
3. Add upstream remote:
   ```bash
   git remote add upstream https://github.com/paxeer/smart-contracts.git
   ```

## Development Setup

### Install Dependencies

```bash
# Using pnpm (recommended)
pnpm install

# Or using npm
npm install

# Or using yarn
yarn install
```

### Environment Configuration

1. Copy the example environment file:
   ```bash
   cp .example.env .env
   ```

2. Fill in your configuration values (see `.example.env` for required variables)

### Compile Contracts

```bash
# Hardhat
pnpm compile

# Foundry
forge build
```

### Run Tests

```bash
# Hardhat tests
pnpm test

# Foundry tests
forge test

# With coverage
pnpm coverage
```

## Making Changes

### Branch Naming Convention

Use descriptive branch names following this pattern:

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation updates
- `refactor/description` - Code refactoring
- `test/description` - Test additions/updates
- `chore/description` - Maintenance tasks

Example: `feature/add-multi-collateral-support`

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding/updating tests
- `chore`: Maintenance tasks
- `perf`: Performance improvements
- `security`: Security improvements

Examples:
```
feat(factory): add batch market creation
fix(amm): correct price calculation overflow
docs: update deployment instructions
test(liquidation): add edge case tests
```

### Keeping Your Fork Updated

```bash
git fetch upstream
git checkout main
git merge upstream/main
```

## Pull Request Process

### Before Submitting

1. **Update your branch** with the latest upstream changes
2. **Run all tests** and ensure they pass
3. **Run linting** and fix any issues
4. **Update documentation** if needed
5. **Add tests** for new functionality

### Submitting a PR

1. Push your branch to your fork
2. Open a Pull Request against `main`
3. Fill out the PR template completely
4. Link any related issues

### PR Requirements

- [ ] Tests pass (`pnpm test`)
- [ ] Linting passes (`pnpm lint`)
- [ ] Documentation updated
- [ ] Changelog updated (if applicable)
- [ ] No unresolved conversations
- [ ] Approved by at least 1 maintainer

### Review Process

1. Automated checks run (CI/CD)
2. Code review by maintainers
3. Address feedback and make changes
4. Final approval and merge

## Coding Standards

### Solidity Style Guide

We follow the [Solidity Style Guide](https://docs.soliditylang.org/en/latest/style-guide.html) with these additions:

#### Naming Conventions

```solidity
// Contracts: PascalCase
contract VirtualMarket { }

// Interfaces: PascalCase with I prefix
interface IVirtualMarket { }

// Libraries: PascalCase with Lib suffix
library MathLib { }

// Functions: camelCase
function calculatePrice() { }

// Constants: SCREAMING_SNAKE_CASE
uint256 public constant MAX_FEE = 1000;

// Private/Internal variables: _prefixed
uint256 private _totalSupply;

// Events: PascalCase
event MarketCreated(address indexed market);

// Errors: PascalCase with contract prefix
error VirtualMarket__InsufficientBalance();
```

#### Code Organization

```solidity
// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.20;

// 1. Imports (sorted alphabetically)
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

// 2. Interfaces

// 3. Libraries

// 4. Contract
contract Example {
    // 4a. Type declarations
    // 4b. State variables
    // 4c. Events
    // 4d. Errors
    // 4e. Modifiers
    // 4f. Constructor
    // 4g. External functions
    // 4h. Public functions
    // 4i. Internal functions
    // 4j. Private functions
    // 4k. View/Pure functions
}
```

#### NatSpec Documentation

All public/external functions must have NatSpec:

```solidity
/// @notice Creates a new virtual market
/// @dev Initializes AMM with fixed reserves
/// @param name The market name
/// @param symbol The token symbol
/// @param collateral The collateral token address
/// @return marketAddress The deployed market address
function createMarket(
    string calldata name,
    string calldata symbol,
    address collateral
) external returns (address marketAddress);
```

### TypeScript/JavaScript Style

- Use TypeScript where possible
- Follow ESLint configuration
- Use async/await over promises
- Prefer `const` over `let`

## Testing Guidelines

### Test Structure

```typescript
describe("ContractName", () => {
  describe("functionName", () => {
    it("should do expected behavior", async () => {
      // Arrange
      // Act
      // Assert
    });

    it("should revert when condition", async () => {
      // ...
    });
  });
});
```

### Test Coverage Requirements

- **Minimum**: 80% line coverage
- **Target**: 95% line coverage
- All public functions must have tests
- Edge cases and reverts must be tested

### Foundry Tests

```solidity
contract VirtualMarketTest is Test {
    function setUp() public {
        // Setup
    }

    function test_Buy_Success() public {
        // Test
    }

    function test_RevertWhen_InsufficientBalance() public {
        vm.expectRevert(VirtualMarket.InsufficientBalance.selector);
        // Call that should revert
    }

    function testFuzz_Buy(uint256 amount) public {
        amount = bound(amount, 1, 1e24);
        // Fuzz test
    }
}
```

## Security

### Reporting Vulnerabilities

**DO NOT** open public issues for security vulnerabilities.

Instead, email: security@paxeer.app

Include:
- Description of vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

### Security Best Practices

When contributing, ensure:

1. **No hardcoded secrets** in code
2. **Reentrancy guards** on external calls
3. **Input validation** on all parameters
4. **Access control** properly implemented
5. **Integer overflow/underflow** handled
6. **Front-running** considerations

## Getting Help

- **Discord**: [Paxeer Discord](https://discord.gg/paxeer)
- **GitHub Issues**: For bugs and features
- **Discussions**: For questions and ideas

## Recognition

Contributors are recognized in:
- CONTRIBUTORS.md file
- Release notes
- Project documentation

Thank you for contributing to Paxeer Markets! 🚀
