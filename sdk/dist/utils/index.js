"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseUSD = parseUSD;
exports.formatUSD = formatUSD;
exports.parseAmount = parseAmount;
exports.formatAmount = formatAmount;
exports.formatPrice = formatPrice;
exports.parsePrice = parsePrice;
exports.leverageToMultiplier = leverageToMultiplier;
exports.multiplierToLeverageBps = multiplierToLeverageBps;
exports.validateLeverage = validateLeverage;
exports.calculateNotional = calculateNotional;
exports.calculateMarginRatio = calculateMarginRatio;
exports.isLiquidatable = isLiquidatable;
exports.calculatePnL = calculatePnL;
exports.calculateFees = calculateFees;
exports.getDeadline = getDeadline;
exports.isDeadlineExpired = isDeadlineExpired;
exports.isValidAddress = isValidAddress;
exports.validateAddress = validateAddress;
exports.checksumAddress = checksumAddress;
exports.encodeEmptySignature = encodeEmptySignature;
exports.estimateGasWithBuffer = estimateGasWithBuffer;
exports.parseContractError = parseContractError;
exports.retry = retry;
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
const ethers_1 = require("ethers");
const config_1 = require("../config");
// ═══════════════════════════════════════════════════════════════════════════
// Amount Formatting
// ═══════════════════════════════════════════════════════════════════════════
function parseUSD(amount) {
    return ethers_1.ethers.parseUnits(amount.toString(), config_1.TRADING_CONSTANTS.STABLECOIN_DECIMALS);
}
function formatUSD(amount) {
    return ethers_1.ethers.formatUnits(amount, config_1.TRADING_CONSTANTS.STABLECOIN_DECIMALS);
}
function parseAmount(amount, decimals = 18) {
    return ethers_1.ethers.parseUnits(amount.toString(), decimals);
}
function formatAmount(amount, decimals = 18) {
    return ethers_1.ethers.formatUnits(amount, decimals);
}
// ═══════════════════════════════════════════════════════════════════════════
// Price Formatting (18 decimals)
// ═══════════════════════════════════════════════════════════════════════════
function formatPrice(price) {
    return ethers_1.ethers.formatUnits(price, 18);
}
function parsePrice(price) {
    return ethers_1.ethers.parseUnits(price.toString(), 18);
}
// ═══════════════════════════════════════════════════════════════════════════
// Leverage Helpers
// ═══════════════════════════════════════════════════════════════════════════
function leverageToMultiplier(leverageBps) {
    return leverageBps / Number(config_1.TRADING_CONSTANTS.BPS);
}
function multiplierToLeverageBps(multiplier) {
    if (multiplier < 1 || multiplier > 10) {
        throw new Error('Leverage multiplier must be between 1x and 10x');
    }
    return Math.round(multiplier * Number(config_1.TRADING_CONSTANTS.BPS));
}
function validateLeverage(leverageBps) {
    if (leverageBps < config_1.TRADING_CONSTANTS.MIN_LEVERAGE_BPS) {
        throw new Error(`Leverage must be at least ${leverageToMultiplier(config_1.TRADING_CONSTANTS.MIN_LEVERAGE_BPS)}x`);
    }
    if (leverageBps > config_1.TRADING_CONSTANTS.MAX_LEVERAGE_BPS) {
        throw new Error(`Leverage must not exceed ${leverageToMultiplier(config_1.TRADING_CONSTANTS.MAX_LEVERAGE_BPS)}x`);
    }
}
// ═══════════════════════════════════════════════════════════════════════════
// Position Helpers
// ═══════════════════════════════════════════════════════════════════════════
function calculateNotional(margin, leverageBps) {
    return (margin * BigInt(leverageBps)) / config_1.TRADING_CONSTANTS.BPS;
}
function calculateMarginRatio(margin, notional) {
    if (notional === 0n)
        return 0;
    return Number((margin * config_1.TRADING_CONSTANTS.BPS) / notional);
}
function isLiquidatable(marginRatioBps) {
    return marginRatioBps < config_1.TRADING_CONSTANTS.LIQUIDATION_THRESHOLD_BPS;
}
function calculatePnL(size, entryPrice, exitPrice, isLong) {
    const priceDiff = exitPrice - entryPrice;
    const sizeAbs = size < 0n ? -size : size;
    if (isLong) {
        return (sizeAbs * priceDiff) / config_1.TRADING_CONSTANTS.ONE;
    }
    else {
        return (sizeAbs * -priceDiff) / config_1.TRADING_CONSTANTS.ONE;
    }
}
// ═══════════════════════════════════════════════════════════════════════════
// Fee Calculation
// ═══════════════════════════════════════════════════════════════════════════
function calculateFees(notional, protocolFeeBps = config_1.TRADING_CONSTANTS.PROTOCOL_FEE_BPS, creatorFeeBps = config_1.TRADING_CONSTANTS.CREATOR_FEE_BPS) {
    const protocolFee = (notional * BigInt(protocolFeeBps)) / config_1.TRADING_CONSTANTS.BPS;
    const creatorFee = (notional * BigInt(creatorFeeBps)) / config_1.TRADING_CONSTANTS.BPS;
    return {
        protocolFee,
        creatorFee,
        totalFee: protocolFee + creatorFee
    };
}
// ═══════════════════════════════════════════════════════════════════════════
// Deadline Helpers
// ═══════════════════════════════════════════════════════════════════════════
function getDeadline(seconds = 300) {
    return Math.floor(Date.now() / 1000) + seconds;
}
function isDeadlineExpired(deadline) {
    return Math.floor(Date.now() / 1000) > deadline;
}
// ═══════════════════════════════════════════════════════════════════════════
// Address Validation
// ═══════════════════════════════════════════════════════════════════════════
function isValidAddress(address) {
    return ethers_1.ethers.isAddress(address);
}
function validateAddress(address, name = 'Address') {
    if (!isValidAddress(address)) {
        throw new Error(`${name} is not a valid Ethereum address: ${address}`);
    }
}
function checksumAddress(address) {
    return ethers_1.ethers.getAddress(address);
}
// ═══════════════════════════════════════════════════════════════════════════
// Transaction Helpers
// ═══════════════════════════════════════════════════════════════════════════
function encodeEmptySignature() {
    return '0x';
}
async function estimateGasWithBuffer(estimatedGas, bufferPercent = 20) {
    return (estimatedGas * BigInt(100 + bufferPercent)) / 100n;
}
// ═══════════════════════════════════════════════════════════════════════════
// Error Helpers
// ═══════════════════════════════════════════════════════════════════════════
function parseContractError(error) {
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
async function retry(fn, maxAttempts = 3, delayMs = 1000) {
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await fn();
        }
        catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            if (attempt < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
            }
        }
    }
    throw lastError;
}
//# sourceMappingURL=index.js.map