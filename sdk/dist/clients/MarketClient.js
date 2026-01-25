"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.MarketClient = void 0;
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
const abi_1 = require("../abi");
const utils_1 = require("../utils");
class MarketClient {
    address;
    contract;
    collateralContract = null;
    signer = null;
    provider;
    constructor(marketAddress, providerOrSigner) {
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        this.address = ethers_1.ethers.getAddress(marketAddress);
        if ('getAddress' in providerOrSigner) {
            this.signer = providerOrSigner;
            this.provider = providerOrSigner.provider;
            this.contract = new ethers_1.Contract(this.address, abi_1.MARKET_ABI, this.signer);
        }
        else {
            this.provider = providerOrSigner;
            this.contract = new ethers_1.Contract(this.address, abi_1.MARKET_ABI, this.provider);
        }
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Read Methods - Market Info
    // ═══════════════════════════════════════════════════════════════════════════
    async getName() {
        return this.contract.name();
    }
    async getSymbol() {
        return this.contract.symbol();
    }
    async getCollateralToken() {
        return this.contract.collateralToken();
    }
    async getCreator() {
        return this.contract.creator();
    }
    async isPaused() {
        return this.contract.isPaused();
    }
    async getMarkPrice() {
        return this.contract.getMarkPrice();
    }
    async getMarketStats() {
        const stats = await this.contract.getMarketStats();
        return {
            markPrice: stats[0],
            totalLongSize: stats[1],
            totalShortSize: stats[2],
            openInterestUsd: stats[3],
            insuranceFund: stats[4],
            totalDeposits: stats[5]
        };
    }
    async getVaultState() {
        const state = await this.contract.vaultState();
        return {
            totalDeposits: state[0],
            protocolFees: state[1],
            creatorFees: state[2],
            insuranceReserve: state[3]
        };
    }
    async getAmmState() {
        const state = await this.contract.getAmmState();
        return {
            baseReserve: state[0],
            quoteReserve: state[1],
            k: state[2]
        };
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Read Methods - User Data
    // ═══════════════════════════════════════════════════════════════════════════
    async getPosition(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        const pos = await this.contract.getPosition(userAddress);
        return {
            size: pos.size,
            margin: pos.margin,
            entryNotional: pos.entryNotional,
            entryPrice: pos.entryPrice,
            leverageBps: pos.leverageBps,
            lastUpdateTime: pos.lastUpdateTime,
            isLeveraged: pos.isLeveraged
        };
    }
    async getPositionInfo(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        const [position, pnlResult, markPrice] = await Promise.all([
            this.getPosition(userAddress),
            this.getPositionPnl(userAddress),
            this.getMarkPrice()
        ]);
        return {
            size: position.size,
            margin: position.margin,
            entryPrice: position.entryPrice,
            markPrice,
            unrealizedPnl: pnlResult.pnl,
            marginRatioBps: pnlResult.marginRatioBps,
            leverageBps: position.leverageBps,
            isLong: position.size > 0n,
            isLeveraged: position.isLeveraged
        };
    }
    async getPositionPnl(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        const result = await this.contract.getPositionPnl(userAddress);
        return {
            pnl: result[0],
            marginRatioBps: result[1]
        };
    }
    async getFreeCollateral(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        return this.contract.getFreeCollateral(userAddress);
    }
    async getUserBalance(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        const balance = await this.contract.userBalances(userAddress);
        const free = await this.getFreeCollateral(userAddress);
        return {
            deposited: balance[0],
            locked: balance[1],
            available: free
        };
    }
    async isLiquidatable(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        return this.contract.isLiquidatable(userAddress);
    }
    async hasPosition(userAddress) {
        const position = await this.getPosition(userAddress);
        return position.size !== 0n;
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Write Methods - Collateral Management
    // ═══════════════════════════════════════════════════════════════════════════
    async deposit(amount) {
        this.requireSigner();
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        try {
            const tx = await this.contract.deposit(amountBn);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    async withdraw(amount) {
        this.requireSigner();
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        try {
            const tx = await this.contract.withdraw(amountBn);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Write Methods - Trading
    // ═══════════════════════════════════════════════════════════════════════════
    async openLong(margin, leverageBps, options = {}) {
        this.requireSigner();
        (0, utils_1.validateLeverage)(leverageBps);
        const marginBn = typeof margin === 'bigint' ? margin : (0, utils_1.parseUSD)(margin.toString());
        const autoPost = options.autoPostAmount ?? 0n;
        const deadline = options.deadlineSeconds ? (0, utils_1.getDeadline)(options.deadlineSeconds) : 0;
        const signature = options.signature ?? (0, utils_1.encodeEmptySignature)();
        try {
            const tx = await this.contract.openLeveragedLong(marginBn, leverageBps, autoPost, deadline, signature);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    async openShort(margin, leverageBps, options = {}) {
        this.requireSigner();
        (0, utils_1.validateLeverage)(leverageBps);
        const marginBn = typeof margin === 'bigint' ? margin : (0, utils_1.parseUSD)(margin.toString());
        const autoPost = options.autoPostAmount ?? 0n;
        const deadline = options.deadlineSeconds ? (0, utils_1.getDeadline)(options.deadlineSeconds) : 0;
        const signature = options.signature ?? (0, utils_1.encodeEmptySignature)();
        try {
            const tx = await this.contract.openLeveragedShort(marginBn, leverageBps, autoPost, deadline, signature);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    async addMargin(amount) {
        this.requireSigner();
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        try {
            const tx = await this.contract.addMargin(amountBn);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    async closePosition() {
        this.requireSigner();
        try {
            const tx = await this.contract.closePosition();
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    async closePositionPartial(closePercentBps) {
        this.requireSigner();
        if (closePercentBps <= 0 || closePercentBps > 10000) {
            throw new Error('Close percentage must be between 1 and 10000 bps (0.01% - 100%)');
        }
        try {
            const tx = await this.contract.closePositionPartial(closePercentBps);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    async liquidate(userAddress) {
        this.requireSigner();
        (0, utils_1.validateAddress)(userAddress, 'User address');
        try {
            const tx = await this.contract.liquidate(userAddress);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Transaction Building (for backend signing)
    // ═══════════════════════════════════════════════════════════════════════════
    buildDepositTx(amount) {
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        const data = this.contract.interface.encodeFunctionData('deposit', [amountBn]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildWithdrawTx(amount) {
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        const data = this.contract.interface.encodeFunctionData('withdraw', [amountBn]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildOpenLongTx(margin, leverageBps, options = {}) {
        (0, utils_1.validateLeverage)(leverageBps);
        const marginBn = typeof margin === 'bigint' ? margin : (0, utils_1.parseUSD)(margin.toString());
        const autoPost = options.autoPostAmount ?? 0n;
        const deadline = options.deadlineSeconds ? (0, utils_1.getDeadline)(options.deadlineSeconds) : 0;
        const signature = options.signature ?? (0, utils_1.encodeEmptySignature)();
        const data = this.contract.interface.encodeFunctionData('openLeveragedLong', [
            marginBn,
            leverageBps,
            autoPost,
            deadline,
            signature
        ]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildOpenShortTx(margin, leverageBps, options = {}) {
        (0, utils_1.validateLeverage)(leverageBps);
        const marginBn = typeof margin === 'bigint' ? margin : (0, utils_1.parseUSD)(margin.toString());
        const autoPost = options.autoPostAmount ?? 0n;
        const deadline = options.deadlineSeconds ? (0, utils_1.getDeadline)(options.deadlineSeconds) : 0;
        const signature = options.signature ?? (0, utils_1.encodeEmptySignature)();
        const data = this.contract.interface.encodeFunctionData('openLeveragedShort', [
            marginBn,
            leverageBps,
            autoPost,
            deadline,
            signature
        ]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildAddMarginTx(amount) {
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        const data = this.contract.interface.encodeFunctionData('addMargin', [amountBn]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildClosePositionTx() {
        const data = this.contract.interface.encodeFunctionData('closePosition', []);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildClosePositionPartialTx(closePercentBps) {
        if (closePercentBps <= 0 || closePercentBps > 10000) {
            throw new Error('Close percentage must be between 1 and 10000 bps');
        }
        const data = this.contract.interface.encodeFunctionData('closePositionPartial', [closePercentBps]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    buildLiquidateTx(userAddress) {
        (0, utils_1.validateAddress)(userAddress, 'User address');
        const data = this.contract.interface.encodeFunctionData('liquidate', [userAddress]);
        return {
            to: this.address,
            data,
            value: 0n
        };
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Collateral Token Helpers
    // ═══════════════════════════════════════════════════════════════════════════
    async getCollateralContract() {
        if (!this.collateralContract) {
            const tokenAddress = await this.getCollateralToken();
            this.collateralContract = new ethers_1.Contract(tokenAddress, abi_1.ERC20_ABI, this.signer ?? this.provider);
        }
        return this.collateralContract;
    }
    async getCollateralBalance(userAddress) {
        const token = await this.getCollateralContract();
        return token.balanceOf(userAddress);
    }
    async getCollateralAllowance(userAddress) {
        const token = await this.getCollateralContract();
        return token.allowance(userAddress, this.address);
    }
    async approveCollateral(amount) {
        this.requireSigner();
        const token = await this.getCollateralContract();
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        try {
            const tx = await token.approve(this.address, amountBn);
            const receipt = await tx.wait();
            return {
                hash: tx.hash,
                blockNumber: receipt?.blockNumber,
                gasUsed: receipt?.gasUsed,
                status: receipt?.status === 1 ? 'success' : 'failed'
            };
        }
        catch (error) {
            return {
                hash: '',
                status: 'failed',
                error: (0, utils_1.parseContractError)(error)
            };
        }
    }
    buildApproveCollateralTx(tokenAddress, amount) {
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        const iface = new ethers_1.ethers.Interface(abi_1.ERC20_ABI);
        const data = iface.encodeFunctionData('approve', [this.address, amountBn]);
        return {
            to: tokenAddress,
            data,
            value: 0n
        };
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Private Helpers
    // ═══════════════════════════════════════════════════════════════════════════
    requireSigner() {
        if (!this.signer) {
            throw new Error('Signer required for write operations');
        }
    }
    getContract() {
        return this.contract;
    }
}
exports.MarketClient = MarketClient;
//# sourceMappingURL=MarketClient.js.map