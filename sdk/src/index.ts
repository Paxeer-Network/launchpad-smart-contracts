// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0

// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.

// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.

// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <http://www.gnu.org/licenses/>.


// ═══════════════════════════════════════════════════════════════════════════
// Paxeer Trading SDK
// ═══════════════════════════════════════════════════════════════════════════

// Main SDK Class
export { PaxeerSDK } from './PaxeerSDK';

// Client Classes
export { MarketClient, FactoryClient } from './clients';

// Types
export * from './types';

// ABIs
export * from './abi';

// Configuration
export {
  PAXEER_MAINNET,
  MAINNET_CONTRACTS,
  DEFAULT_CONFIG,
  TRADING_CONSTANTS,
  createConfig
} from './config';

// Utilities
export {
  parseUSD,
  formatUSD,
  parseAmount,
  formatAmount,
  formatPrice,
  parsePrice,
  leverageToMultiplier,
  multiplierToLeverageBps,
  validateLeverage,
  calculateNotional,
  calculateMarginRatio,
  isLiquidatable,
  calculatePnL,
  calculateFees,
  getDeadline,
  isDeadlineExpired,
  isValidAddress,
  validateAddress,
  checksumAddress,
  encodeEmptySignature,
  estimateGasWithBuffer,
  parseContractError,
  retry
} from './utils';
