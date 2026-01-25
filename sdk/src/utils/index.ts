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


import { ethers, BigNumberish } from 'ethers';
import { TRADING_CONSTANTS } from '../config';

// ═══════════════════════════════════════════════════════════════════════════
// Amount Formatting
// ═══════════════════════════════════════════════════════════════════════════

export function parseUSD(amount: string | number): bigint {
  return ethers.parseUnits(amount.toString(), TRADING_CONSTANTS.STABLECOIN_DECIMALS);
}

export function formatUSD(amount: BigNumberish): string {
  return ethers.formatUnits(amount, TRADING_CONSTANTS.STABLECOIN_DECIMALS);
}

export function parseAmount(amount: string | number, decimals: number = 18): bigint {
  return ethers.parseUnits(amount.toString(), decimals);
}

export function formatAmount(amount: BigNumberish, decimals: number = 18): string {
  return ethers.formatUnits(amount, decimals);
}

// ═══════════════════════════════════════════════════════════════════════════
// Price Formatting (18 decimals)
// ═══════════════════════════════════════════════════════════════════════════

export function formatPrice(price: BigNumberish): string {
  return ethers.formatUnits(price, 18);
}

export function parsePrice(price: string | number): bigint {
  return ethers.parseUnits(price.toString(), 18);
}

// ═══════════════════════════════════════════════════════════════════════════
// Leverage Helpers
// ═══════════════════════════════════════════════════════════════════════════

export function leverageToMultiplier(leverageBps: number): number {
  return leverageBps / Number(TRADING_CONSTANTS.BPS);
}

export function multiplierToLeverageBps(multiplier: number): number {
  if (multiplier < 1 || multiplier > 10) {
    throw new Error('Leverage multiplier must be between 1x and 10x');
  }
  return Math.round(multiplier * Number(TRADING_CONSTANTS.BPS));
}

export function validateLeverage(leverageBps: number): void {
  if (leverageBps < TRADING_CONSTANTS.MIN_LEVERAGE_BPS) {
    throw new Error(`Leverage must be at least ${leverageToMultiplier(TRADING_CONSTANTS.MIN_LEVERAGE_BPS)}x`);
  }
  if (leverageBps > TRADING_CONSTANTS.MAX_LEVERAGE_BPS) {
    throw new Error(`Leverage must not exceed ${leverageToMultiplier(TRADING_CONSTANTS.MAX_LEVERAGE_BPS)}x`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Position Helpers
// ═══════════════════════════════════════════════════════════════════════════

export function calculateNotional(margin: bigint, leverageBps: number): bigint {
  return (margin * BigInt(leverageBps)) / TRADING_CONSTANTS.BPS;
}

export function calculateMarginRatio(margin: bigint, notional: bigint): number {
  if (notional === 0n) return 0;
  return Number((margin * TRADING_CONSTANTS.BPS) / notional);
}

export function isLiquidatable(marginRatioBps: number): boolean {
  return marginRatioBps < TRADING_CONSTANTS.LIQUIDATION_THRESHOLD_BPS;
}

export function calculatePnL(
  size: bigint,
  entryPrice: bigint,
  exitPrice: bigint,
  isLong: boolean
): bigint {
  const priceDiff = exitPrice - entryPrice;
  const sizeAbs = size < 0n ? -size : size;
  
  if (isLong) {
    return (sizeAbs * priceDiff) / TRADING_CONSTANTS.ONE;
  } else {
    return (sizeAbs * -priceDiff) / TRADING_CONSTANTS.ONE;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Fee Calculation
// ═══════════════════════════════════════════════════════════════════════════

export function calculateFees(
  notional: bigint,
  protocolFeeBps: number = TRADING_CONSTANTS.PROTOCOL_FEE_BPS,
  creatorFeeBps: number = TRADING_CONSTANTS.CREATOR_FEE_BPS
): { protocolFee: bigint; creatorFee: bigint; totalFee: bigint } {
  const protocolFee = (notional * BigInt(protocolFeeBps)) / TRADING_CONSTANTS.BPS;
  const creatorFee = (notional * BigInt(creatorFeeBps)) / TRADING_CONSTANTS.BPS;
  return {
    protocolFee,
    creatorFee,
    totalFee: protocolFee + creatorFee
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// Deadline Helpers
// ═══════════════════════════════════════════════════════════════════════════

export function getDeadline(seconds: number = 300): number {
  return Math.floor(Date.now() / 1000) + seconds;
}

export function isDeadlineExpired(deadline: number): boolean {
  return Math.floor(Date.now() / 1000) > deadline;
}

// ═══════════════════════════════════════════════════════════════════════════
// Address Validation
// ═══════════════════════════════════════════════════════════════════════════

export function isValidAddress(address: string): boolean {
  return ethers.isAddress(address);
}

export function validateAddress(address: string, name: string = 'Address'): void {
  if (!isValidAddress(address)) {
    throw new Error(`${name} is not a valid Ethereum address: ${address}`);
  }
}

export function checksumAddress(address: string): string {
  return ethers.getAddress(address);
}

// ═══════════════════════════════════════════════════════════════════════════
// Transaction Helpers
// ═══════════════════════════════════════════════════════════════════════════

export function encodeEmptySignature(): string {
  return '0x';
}

export async function estimateGasWithBuffer(
  estimatedGas: bigint,
  bufferPercent: number = 20
): Promise<bigint> {
  return (estimatedGas * BigInt(100 + bufferPercent)) / 100n;
}

// ═══════════════════════════════════════════════════════════════════════════
// Error Helpers
// ═══════════════════════════════════════════════════════════════════════════

export function parseContractError(error: unknown): string {
  if (error instanceof Error) {
    // Check for revert reason
    const message = error.message;
    
    // Extract revert reason if present
    const revertMatch = message.match(/reason="([^"]+)"/);
    if (revertMatch) {
      return revertMatch[1];
    }
    
    // Check for common error patterns
    if (message.includes('execution reverted')) {
      return 'Transaction reverted - check position state and collateral';
    }
    
    if (message.includes('insufficient funds')) {
      return 'Insufficient funds for transaction';
    }
    
    if (message.includes('nonce')) {
      return 'Nonce mismatch - pending transaction?';
    }
    
    return message;
  }
  
  return 'Unknown error occurred';
}

// ═══════════════════════════════════════════════════════════════════════════
// Retry Helper
// ═══════════════════════════════════════════════════════════════════════════

export async function retry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }
  
  throw lastError;
}
