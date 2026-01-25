"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.retry = exports.parseContractError = exports.estimateGasWithBuffer = exports.encodeEmptySignature = exports.checksumAddress = exports.validateAddress = exports.isValidAddress = exports.isDeadlineExpired = exports.getDeadline = exports.calculateFees = exports.calculatePnL = exports.isLiquidatable = exports.calculateMarginRatio = exports.calculateNotional = exports.validateLeverage = exports.multiplierToLeverageBps = exports.leverageToMultiplier = exports.parsePrice = exports.formatPrice = exports.formatAmount = exports.parseAmount = exports.formatUSD = exports.parseUSD = exports.createConfig = exports.TRADING_CONSTANTS = exports.DEFAULT_CONFIG = exports.MAINNET_CONTRACTS = exports.PAXEER_MAINNET = exports.FactoryClient = exports.MarketClient = exports.PaxeerSDK = void 0;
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
var PaxeerSDK_1 = require("./PaxeerSDK");
Object.defineProperty(exports, "PaxeerSDK", { enumerable: true, get: function () { return PaxeerSDK_1.PaxeerSDK; } });
// Client Classes
var clients_1 = require("./clients");
Object.defineProperty(exports, "MarketClient", { enumerable: true, get: function () { return clients_1.MarketClient; } });
Object.defineProperty(exports, "FactoryClient", { enumerable: true, get: function () { return clients_1.FactoryClient; } });
// Types
__exportStar(require("./types"), exports);
// ABIs
__exportStar(require("./abi"), exports);
// Configuration
var config_1 = require("./config");
Object.defineProperty(exports, "PAXEER_MAINNET", { enumerable: true, get: function () { return config_1.PAXEER_MAINNET; } });
Object.defineProperty(exports, "MAINNET_CONTRACTS", { enumerable: true, get: function () { return config_1.MAINNET_CONTRACTS; } });
Object.defineProperty(exports, "DEFAULT_CONFIG", { enumerable: true, get: function () { return config_1.DEFAULT_CONFIG; } });
Object.defineProperty(exports, "TRADING_CONSTANTS", { enumerable: true, get: function () { return config_1.TRADING_CONSTANTS; } });
Object.defineProperty(exports, "createConfig", { enumerable: true, get: function () { return config_1.createConfig; } });
// Utilities
var utils_1 = require("./utils");
Object.defineProperty(exports, "parseUSD", { enumerable: true, get: function () { return utils_1.parseUSD; } });
Object.defineProperty(exports, "formatUSD", { enumerable: true, get: function () { return utils_1.formatUSD; } });
Object.defineProperty(exports, "parseAmount", { enumerable: true, get: function () { return utils_1.parseAmount; } });
Object.defineProperty(exports, "formatAmount", { enumerable: true, get: function () { return utils_1.formatAmount; } });
Object.defineProperty(exports, "formatPrice", { enumerable: true, get: function () { return utils_1.formatPrice; } });
Object.defineProperty(exports, "parsePrice", { enumerable: true, get: function () { return utils_1.parsePrice; } });
Object.defineProperty(exports, "leverageToMultiplier", { enumerable: true, get: function () { return utils_1.leverageToMultiplier; } });
Object.defineProperty(exports, "multiplierToLeverageBps", { enumerable: true, get: function () { return utils_1.multiplierToLeverageBps; } });
Object.defineProperty(exports, "validateLeverage", { enumerable: true, get: function () { return utils_1.validateLeverage; } });
Object.defineProperty(exports, "calculateNotional", { enumerable: true, get: function () { return utils_1.calculateNotional; } });
Object.defineProperty(exports, "calculateMarginRatio", { enumerable: true, get: function () { return utils_1.calculateMarginRatio; } });
Object.defineProperty(exports, "isLiquidatable", { enumerable: true, get: function () { return utils_1.isLiquidatable; } });
Object.defineProperty(exports, "calculatePnL", { enumerable: true, get: function () { return utils_1.calculatePnL; } });
Object.defineProperty(exports, "calculateFees", { enumerable: true, get: function () { return utils_1.calculateFees; } });
Object.defineProperty(exports, "getDeadline", { enumerable: true, get: function () { return utils_1.getDeadline; } });
Object.defineProperty(exports, "isDeadlineExpired", { enumerable: true, get: function () { return utils_1.isDeadlineExpired; } });
Object.defineProperty(exports, "isValidAddress", { enumerable: true, get: function () { return utils_1.isValidAddress; } });
Object.defineProperty(exports, "validateAddress", { enumerable: true, get: function () { return utils_1.validateAddress; } });
Object.defineProperty(exports, "checksumAddress", { enumerable: true, get: function () { return utils_1.checksumAddress; } });
Object.defineProperty(exports, "encodeEmptySignature", { enumerable: true, get: function () { return utils_1.encodeEmptySignature; } });
Object.defineProperty(exports, "estimateGasWithBuffer", { enumerable: true, get: function () { return utils_1.estimateGasWithBuffer; } });
Object.defineProperty(exports, "parseContractError", { enumerable: true, get: function () { return utils_1.parseContractError; } });
Object.defineProperty(exports, "retry", { enumerable: true, get: function () { return utils_1.retry; } });
//# sourceMappingURL=index.js.map