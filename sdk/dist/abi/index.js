"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.MARKET_ABI = exports.FACTORY_MANAGER_ABI = exports.PAXEER_FACTORY_ABI = exports.ERC20_ABI = void 0;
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
exports.ERC20_ABI = [
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
    "function totalSupply() view returns (uint256)",
    "function balanceOf(address owner) view returns (uint256)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function transfer(address to, uint256 amount) returns (bool)",
    "function transferFrom(address from, address to, uint256 amount) returns (bool)",
    "event Transfer(address indexed from, address indexed to, uint256 value)",
    "event Approval(address indexed owner, address indexed spender, uint256 value)"
];
exports.PAXEER_FACTORY_ABI = [
    // State variables
    "function eventEmitter() view returns (address)",
    "function manager() view returns (address)",
    "function BASE_RESERVE() view returns (uint256)",
    "function QUOTE_RESERVE() view returns (uint256)",
    // Market ledger
    "function markets(uint256 index) view returns (address)",
    "function symbolToMarket(string symbol) view returns (address)",
    "function isMarket(address market) view returns (bool)",
    "function marketCreator(address market) view returns (address)",
    "function marketIndex(address market) view returns (uint256)",
    "function acceptedCollateral(address token) view returns (bool)",
    // View functions
    "function getMarketCount() view returns (uint256)",
    "function getAllMarkets() view returns (address[])",
    "function getMarketsByCreator(address creator) view returns (address[])",
    // Write functions
    "function createMarket(string name, string symbol, address collateral) returns (address market)",
    "function setManager(address _manager)",
    "function addAcceptedCollateral(address token)",
    "function removeAcceptedCollateral(address token)",
    // Events
    "event MarketCreated(address indexed market, string name, string symbol, address indexed collateral, address indexed creator, uint256 index)",
    "event ManagerSet(address indexed manager)",
    "event CollateralAdded(address indexed token)",
    "event CollateralRemoved(address indexed token)"
];
exports.FACTORY_MANAGER_ABI = [
    // State variables
    "function factory() view returns (address)",
    "function treasury() view returns (address)",
    "function creationFee() view returns (uint256)",
    // Admin functions
    "function pauseMarket(address market, bool isPaused)",
    "function setMarketFees(address market, uint256 protocolFeeBps, uint256 creatorFeeBps)",
    "function setMaxLeverage(address market, uint256 maxLeverageBps)",
    "function withdrawProtocolFees(address market, address recipient)",
    "function withdrawCreatorFees(address market, address recipient)",
    // Collateral management
    "function addCollateral(address token)",
    "function removeCollateral(address token)",
    // View functions
    "function getMarketInfo(address market) view returns (string name, string symbol, uint256 price, address collateral, address creator)",
    "function getMarketStats(address market) view returns (uint256 markPrice, uint256 totalLongSize, uint256 totalShortSize, uint256 openInterestUsd, uint256 insuranceFund, uint256 totalDeposits)",
    // Config
    "function setTreasury(address _treasury)",
    "function setCreationFee(uint256 _fee)",
    // Emergency
    "function emergencyWithdraw(address token, address recipient, uint256 amount)",
    // Events
    "event MarketPaused(address indexed market, bool isPaused)",
    "event FeesUpdated(address indexed market, uint256 protocolFeeBps, uint256 creatorFeeBps)",
    "event MaxLeverageUpdated(address indexed market, uint256 maxLeverageBps)",
    "event FeesWithdrawn(address indexed market, address indexed recipient, uint256 protocolAmount, uint256 creatorAmount)",
    "event TreasuryUpdated(address indexed treasury)",
    "event CreationFeeUpdated(uint256 fee)"
];
exports.MARKET_ABI = [
    // State variables
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function collateralToken() view returns (address)",
    "function creator() view returns (address)",
    "function eventEmitter() view returns (address)",
    "function isPaused() view returns (bool)",
    "function totalLongSize() view returns (uint256)",
    "function totalShortSize() view returns (uint256)",
    "function openInterestUsd() view returns (uint256)",
    // Fee config
    "function protocolFeeBps() view returns (uint256)",
    "function creatorFeeBps() view returns (uint256)",
    "function maxLeverageBps() view returns (uint256)",
    // Vault state
    "function vaultState() view returns (uint256 totalDeposits, uint256 protocolFees, uint256 creatorFees, uint256 insuranceReserve)",
    "function userBalances(address user) view returns (uint256 deposited, uint256 locked)",
    // Position state
    "function positions(address user) view returns (int256 size, uint256 margin, uint256 entryNotional, uint256 entryPrice, uint256 leverageBps, uint256 lastUpdateTime, bool isLeveraged)",
    "function getPosition(address user) view returns (tuple(int256 size, uint256 margin, uint256 entryNotional, uint256 entryPrice, uint256 leverageBps, uint256 lastUpdateTime, bool isLeveraged))",
    // Pricing
    "function getMarkPrice() view returns (uint256)",
    "function getAmmState() view returns (uint256 baseReserve, uint256 quoteReserve, uint256 k)",
    // Position info
    "function getPositionPnl(address user) view returns (int256 pnl, uint256 marginRatioBps)",
    "function getFreeCollateral(address user) view returns (uint256)",
    "function getMarketStats() view returns (uint256 markPrice, uint256 totalLongSize, uint256 totalShortSize, uint256 openInterestUsd, uint256 insuranceFund, uint256 totalDeposits)",
    // Deposit/Withdraw
    "function deposit(uint256 amount)",
    "function withdraw(uint256 amount)",
    // Trading - Leveraged
    "function openLeveragedLong(uint256 margin, uint256 leverageBps, uint256 autoPostAmount, uint256 deadline, bytes signature)",
    "function openLeveragedShort(uint256 margin, uint256 leverageBps, uint256 autoPostAmount, uint256 deadline, bytes signature)",
    // Trading - Spot
    "function openLong(uint256 amount)",
    "function openShort(uint256 amount)",
    // Position management
    "function addMargin(uint256 amount)",
    "function closePosition()",
    "function closePositionPartial(uint256 closePercentBps)",
    // Liquidation
    "function liquidate(address user)",
    "function isLiquidatable(address user) view returns (bool)",
    // Admin
    "function setPaused(bool _isPaused)",
    "function setFees(uint256 _protocolFeeBps, uint256 _creatorFeeBps)",
    "function setMaxLeverage(uint256 _maxLeverageBps)",
    "function withdrawFees(address protocolRecipient, address creatorRecipient)",
    // Events
    "event Deposited(address indexed user, uint256 amount)",
    "event Withdrawn(address indexed user, uint256 amount)",
    "event PositionOpened(address indexed user, bool isLong, bool isLeveraged, int256 size, uint256 price, uint256 margin, uint256 leverageBps)",
    "event PositionClosed(address indexed user, int256 size, uint256 exitPrice, int256 realizedPnl)",
    "event PositionReduced(address indexed user, int256 sizeClosed, uint256 exitPrice, int256 realizedPnl)",
    "event MarginAdded(address indexed user, uint256 amount, uint256 newMargin)",
    "event Liquidated(address indexed user, address indexed liquidator, int256 size, uint256 price, int256 pnl)",
    "event FeesCollected(uint256 protocolFee, uint256 creatorFee)",
    "event PriceUpdated(uint256 price, uint256 baseReserve, uint256 quoteReserve)"
];
//# sourceMappingURL=index.js.map