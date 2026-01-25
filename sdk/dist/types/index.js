"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.MIN_LEVERAGE_BPS = exports.MAX_LEVERAGE_BPS = exports.STABLECOIN_DECIMALS = exports.ONE = exports.BPS = exports.PositionStatus = exports.OrderSide = exports.Collateral = void 0;
// ═══════════════════════════════════════════════════════════════════════════
// Enums
// ═══════════════════════════════════════════════════════════════════════════
var Collateral;
(function (Collateral) {
    Collateral["USDC"] = "USDC";
    Collateral["USDT"] = "USDT";
})(Collateral || (exports.Collateral = Collateral = {}));
var OrderSide;
(function (OrderSide) {
    OrderSide["Long"] = "long";
    OrderSide["Short"] = "short";
})(OrderSide || (exports.OrderSide = OrderSide = {}));
var PositionStatus;
(function (PositionStatus) {
    PositionStatus["None"] = "none";
    PositionStatus["Open"] = "open";
    PositionStatus["Liquidatable"] = "liquidatable";
})(PositionStatus || (exports.PositionStatus = PositionStatus = {}));
// ═══════════════════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════════════════
exports.BPS = 10000n;
exports.ONE = 10n ** 18n;
exports.STABLECOIN_DECIMALS = 6;
exports.MAX_LEVERAGE_BPS = 100000; // 10x
exports.MIN_LEVERAGE_BPS = 10000; // 1x
//# sourceMappingURL=index.js.map