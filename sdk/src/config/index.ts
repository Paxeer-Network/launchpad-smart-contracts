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


import { NetworkConfig, ContractAddresses, SDKConfig } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// Paxeer Network Configuration
// ═══════════════════════════════════════════════════════════════════════════

export const PAXEER_MAINNET: NetworkConfig = {
  chainId: 125,
  rpcUrl: 'https://mainnet-beta.rpc.hyperpaxeer.com/rpc',
  name: 'Paxeer Network',
  explorerUrl: 'https://paxscan.paxeer.app'
};

// ═══════════════════════════════════════════════════════════════════════════
// Deployed Contract Addresses
// ═══════════════════════════════════════════════════════════════════════════

export const MAINNET_CONTRACTS: ContractAddresses = {
  factory: '0x10fB8758cca94CA6d59d91E582B54C4Aab2dFAD1',
  factoryManager: '0x4ee12f0E22a72b67917e88733350014DeBA71941',
  eventEmitter: '0x5E64bf66fC6f01dF089F22A0d8E1A3e02F56Ab9c',
  stablecoins: {
    USDC: '0xf8850b62AE017c55be7f571BBad840b4f3DA7D49',
    USDT: '0x5dfE06Ae465a39c442c45ed273c523BaC2d1f6a8'
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// Default SDK Configuration
// ═══════════════════════════════════════════════════════════════════════════

export const DEFAULT_CONFIG: SDKConfig = {
  network: PAXEER_MAINNET,
  contracts: MAINNET_CONTRACTS,
  defaultGasLimit: 500000n,
  defaultDeadlineSeconds: 300 // 5 minutes
};

// ═══════════════════════════════════════════════════════════════════════════
// Trading Constants
// ═══════════════════════════════════════════════════════════════════════════

export const TRADING_CONSTANTS = {
  BPS: 10000n,
  ONE: 10n ** 18n,
  STABLECOIN_DECIMALS: 6,
  MIN_MARGIN: 10n * 10n ** 6n,        // 10 USD minimum
  MAX_LEVERAGE_BPS: 100000,            // 10x
  MIN_LEVERAGE_BPS: 10000,             // 1x
  DEFAULT_LEVERAGE_BPS: 20000,         // 2x
  LIQUIDATION_THRESHOLD_BPS: 500,      // 5%
  PROTOCOL_FEE_BPS: 30,                // 0.3%
  CREATOR_FEE_BPS: 20                  // 0.2%
};

// ═══════════════════════════════════════════════════════════════════════════
// Helper to create custom config
// ═══════════════════════════════════════════════════════════════════════════

export function createConfig(
  overrides: Partial<SDKConfig> = {}
): SDKConfig {
  return {
    ...DEFAULT_CONFIG,
    ...overrides,
    network: {
      ...DEFAULT_CONFIG.network,
      ...overrides.network
    },
    contracts: {
      ...DEFAULT_CONFIG.contracts,
      ...overrides.contracts,
      stablecoins: {
        ...DEFAULT_CONFIG.contracts.stablecoins,
        ...overrides.contracts?.stablecoins
      }
    }
  };
}
