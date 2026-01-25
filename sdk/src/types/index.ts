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


import { BigNumberish, BytesLike } from 'ethers';

// ═══════════════════════════════════════════════════════════════════════════
// Network Configuration
// ═══════════════════════════════════════════════════════════════════════════

export interface NetworkConfig {
  chainId: number;
  rpcUrl: string;
  name: string;
  explorerUrl?: string;
}

export interface ContractAddresses {
  factory: string;
  factoryManager: string;
  eventEmitter: string;
  stablecoins: {
    USDC: string;
    USDT: string;
  };
}

export interface SDKConfig {
  network: NetworkConfig;
  contracts: ContractAddresses;
  defaultGasLimit?: bigint;
  defaultDeadlineSeconds?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// Position Types
// ═══════════════════════════════════════════════════════════════════════════

export interface Position {
  size: bigint;
  margin: bigint;
  entryNotional: bigint;
  entryPrice: bigint;
  leverageBps: bigint;
  lastUpdateTime: bigint;
  isLeveraged: boolean;
}

export interface PositionInfo {
  size: bigint;
  margin: bigint;
  entryPrice: bigint;
  markPrice: bigint;
  unrealizedPnl: bigint;
  marginRatioBps: bigint;
  leverageBps: bigint;
  isLong: boolean;
  isLeveraged: boolean;
}

export interface PnLResult {
  pnl: bigint;
  marginRatioBps: bigint;
}

// ═══════════════════════════════════════════════════════════════════════════
// Market Types
// ═══════════════════════════════════════════════════════════════════════════

export interface MarketInfo {
  address: string;
  name: string;
  symbol: string;
  markPrice: bigint;
  collateralToken: string;
  creator: string;
}

export interface MarketStats {
  markPrice: bigint;
  totalLongSize: bigint;
  totalShortSize: bigint;
  openInterestUsd: bigint;
  insuranceFund: bigint;
  totalDeposits: bigint;
}

export interface VaultState {
  totalDeposits: bigint;
  protocolFees: bigint;
  creatorFees: bigint;
  insuranceReserve: bigint;
}

export interface UserBalance {
  deposited: bigint;
  locked: bigint;
  available: bigint;
}

// ═══════════════════════════════════════════════════════════════════════════
// Transaction Types
// ═══════════════════════════════════════════════════════════════════════════

export interface TransactionRequest {
  to: string;
  data: string;
  value?: bigint;
  gasLimit?: bigint;
  gasPrice?: bigint;
  maxFeePerGas?: bigint;
  maxPriorityFeePerGas?: bigint;
  nonce?: number;
  chainId?: number;
}

export interface SignedTransaction {
  rawTransaction: string;
  hash: string;
}

export interface TransactionResult {
  hash: string;
  blockNumber?: number;
  gasUsed?: bigint;
  status: 'pending' | 'success' | 'failed';
  error?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Trading Order Types
// ═══════════════════════════════════════════════════════════════════════════

export interface OpenPositionParams {
  marketAddress: string;
  margin: BigNumberish;
  leverageBps: number;
  isLong: boolean;
  autoPostAmount?: BigNumberish;
  deadline?: number;
  signature?: BytesLike;
}

export interface ClosePositionParams {
  marketAddress: string;
  closePercentBps?: number; // 10000 = 100%, default full close
}

export interface AddMarginParams {
  marketAddress: string;
  amount: BigNumberish;
}

export interface DepositParams {
  marketAddress: string;
  amount: BigNumberish;
}

export interface WithdrawParams {
  marketAddress: string;
  amount: BigNumberish;
}

export interface ApprovalParams {
  tokenAddress: string;
  spenderAddress: string;
  amount: BigNumberish;
}

// ═══════════════════════════════════════════════════════════════════════════
// Factory Types
// ═══════════════════════════════════════════════════════════════════════════

export interface CreateMarketParams {
  name: string;
  symbol: string;
  collateralToken: string;
}

export interface MarketCreatedEvent {
  market: string;
  name: string;
  symbol: string;
  collateral: string;
  creator: string;
  index: bigint;
}

// ═══════════════════════════════════════════════════════════════════════════
// Callback Types
// ═══════════════════════════════════════════════════════════════════════════

export type TransactionCallback = (tx: TransactionResult) => void;
export type ErrorCallback = (error: Error) => void;

// ═══════════════════════════════════════════════════════════════════════════
// Enums
// ═══════════════════════════════════════════════════════════════════════════

export enum Collateral {
  USDC = 'USDC',
  USDT = 'USDT'
}

export enum OrderSide {
  Long = 'long',
  Short = 'short'
}

export enum PositionStatus {
  None = 'none',
  Open = 'open',
  Liquidatable = 'liquidatable'
}

// ═══════════════════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════════════════

export const BPS = 10000n;
export const ONE = 10n ** 18n;
export const STABLECOIN_DECIMALS = 6;
export const MAX_LEVERAGE_BPS = 100000; // 10x
export const MIN_LEVERAGE_BPS = 10000;  // 1x
