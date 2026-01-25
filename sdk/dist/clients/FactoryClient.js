"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.FactoryClient = void 0;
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
class FactoryClient {
    factoryAddress;
    managerAddress;
    factoryContract;
    managerContract;
    signer = null;
    provider;
    constructor(factoryAddress, managerAddress, providerOrSigner) {
        (0, utils_1.validateAddress)(factoryAddress, 'Factory address');
        (0, utils_1.validateAddress)(managerAddress, 'Manager address');
        this.factoryAddress = ethers_1.ethers.getAddress(factoryAddress);
        this.managerAddress = ethers_1.ethers.getAddress(managerAddress);
        if ('getAddress' in providerOrSigner) {
            this.signer = providerOrSigner;
            this.provider = providerOrSigner.provider;
            this.factoryContract = new ethers_1.Contract(this.factoryAddress, abi_1.PAXEER_FACTORY_ABI, this.signer);
            this.managerContract = new ethers_1.Contract(this.managerAddress, abi_1.FACTORY_MANAGER_ABI, this.signer);
        }
        else {
            this.provider = providerOrSigner;
            this.factoryContract = new ethers_1.Contract(this.factoryAddress, abi_1.PAXEER_FACTORY_ABI, this.provider);
            this.managerContract = new ethers_1.Contract(this.managerAddress, abi_1.FACTORY_MANAGER_ABI, this.provider);
        }
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Read Methods - Factory
    // ═══════════════════════════════════════════════════════════════════════════
    async getMarketCount() {
        const count = await this.factoryContract.getMarketCount();
        return Number(count);
    }
    async getAllMarkets() {
        return this.factoryContract.getAllMarkets();
    }
    async getMarketBySymbol(symbol) {
        return this.factoryContract.symbolToMarket(symbol);
    }
    async getMarketByIndex(index) {
        return this.factoryContract.markets(index);
    }
    async isMarket(address) {
        (0, utils_1.validateAddress)(address, 'Market address');
        return this.factoryContract.isMarket(address);
    }
    async getMarketCreator(marketAddress) {
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        return this.factoryContract.marketCreator(marketAddress);
    }
    async getMarketsByCreator(creatorAddress) {
        (0, utils_1.validateAddress)(creatorAddress, 'Creator address');
        return this.factoryContract.getMarketsByCreator(creatorAddress);
    }
    async isAcceptedCollateral(tokenAddress) {
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        return this.factoryContract.acceptedCollateral(tokenAddress);
    }
    async getEventEmitter() {
        return this.factoryContract.eventEmitter();
    }
    async getManager() {
        return this.factoryContract.manager();
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Read Methods - Manager
    // ═══════════════════════════════════════════════════════════════════════════
    async getMarketInfo(marketAddress) {
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        const info = await this.managerContract.getMarketInfo(marketAddress);
        return {
            address: marketAddress,
            name: info[0],
            symbol: info[1],
            markPrice: info[2],
            collateralToken: info[3],
            creator: info[4]
        };
    }
    async getMarketStats(marketAddress) {
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        const stats = await this.managerContract.getMarketStats(marketAddress);
        return {
            markPrice: stats[0],
            totalLongSize: stats[1],
            totalShortSize: stats[2],
            openInterestUsd: stats[3],
            insuranceFund: stats[4],
            totalDeposits: stats[5]
        };
    }
    async getTreasury() {
        return this.managerContract.treasury();
    }
    async getCreationFee() {
        return this.managerContract.creationFee();
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Write Methods - Market Creation
    // ═══════════════════════════════════════════════════════════════════════════
    async createMarket(name, symbol, collateralToken) {
        this.requireSigner();
        (0, utils_1.validateAddress)(collateralToken, 'Collateral token');
        try {
            const tx = await this.factoryContract.createMarket(name, symbol, collateralToken);
            const receipt = await tx.wait();
            // Parse MarketCreated event to get new market address
            let marketAddress;
            if (receipt?.logs) {
                for (const log of receipt.logs) {
                    try {
                        const parsed = this.factoryContract.interface.parseLog({
                            topics: log.topics,
                            data: log.data
                        });
                        if (parsed?.name === 'MarketCreated') {
                            marketAddress = parsed.args.market;
                            break;
                        }
                    }
                    catch {
                        continue;
                    }
                }
            }
            // Fallback: query by symbol
            if (!marketAddress) {
                marketAddress = await this.getMarketBySymbol(symbol);
            }
            return {
                result: {
                    hash: tx.hash,
                    blockNumber: receipt?.blockNumber,
                    gasUsed: receipt?.gasUsed,
                    status: receipt?.status === 1 ? 'success' : 'failed'
                },
                marketAddress
            };
        }
        catch (error) {
            return {
                result: {
                    hash: '',
                    status: 'failed',
                    error: (0, utils_1.parseContractError)(error)
                }
            };
        }
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Write Methods - Admin (Owner only)
    // ═══════════════════════════════════════════════════════════════════════════
    async addAcceptedCollateral(tokenAddress) {
        this.requireSigner();
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        try {
            const tx = await this.factoryContract.addAcceptedCollateral(tokenAddress);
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
    async removeAcceptedCollateral(tokenAddress) {
        this.requireSigner();
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        try {
            const tx = await this.factoryContract.removeAcceptedCollateral(tokenAddress);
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
    async pauseMarket(marketAddress, isPaused) {
        this.requireSigner();
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        try {
            const tx = await this.managerContract.pauseMarket(marketAddress, isPaused);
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
    async setMarketFees(marketAddress, protocolFeeBps, creatorFeeBps) {
        this.requireSigner();
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        try {
            const tx = await this.managerContract.setMarketFees(marketAddress, protocolFeeBps, creatorFeeBps);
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
    async setMaxLeverage(marketAddress, maxLeverageBps) {
        this.requireSigner();
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        try {
            const tx = await this.managerContract.setMaxLeverage(marketAddress, maxLeverageBps);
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
    async withdrawProtocolFees(marketAddress, recipient) {
        this.requireSigner();
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        (0, utils_1.validateAddress)(recipient, 'Recipient address');
        try {
            const tx = await this.managerContract.withdrawProtocolFees(marketAddress, recipient);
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
    async withdrawCreatorFees(marketAddress, recipient) {
        this.requireSigner();
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        (0, utils_1.validateAddress)(recipient, 'Recipient address');
        try {
            const tx = await this.managerContract.withdrawCreatorFees(marketAddress, recipient);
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
    // Transaction Building
    // ═══════════════════════════════════════════════════════════════════════════
    buildCreateMarketTx(name, symbol, collateralToken) {
        (0, utils_1.validateAddress)(collateralToken, 'Collateral token');
        const data = this.factoryContract.interface.encodeFunctionData('createMarket', [
            name,
            symbol,
            collateralToken
        ]);
        return {
            to: this.factoryAddress,
            data,
            value: 0n
        };
    }
    buildAddCollateralTx(tokenAddress) {
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        const data = this.factoryContract.interface.encodeFunctionData('addAcceptedCollateral', [tokenAddress]);
        return {
            to: this.factoryAddress,
            data,
            value: 0n
        };
    }
    buildPauseMarketTx(marketAddress, isPaused) {
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        const data = this.managerContract.interface.encodeFunctionData('pauseMarket', [marketAddress, isPaused]);
        return {
            to: this.managerAddress,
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
    getFactoryContract() {
        return this.factoryContract;
    }
    getManagerContract() {
        return this.managerContract;
    }
}
exports.FactoryClient = FactoryClient;
//# sourceMappingURL=FactoryClient.js.map