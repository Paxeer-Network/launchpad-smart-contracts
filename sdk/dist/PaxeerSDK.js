"use strict";
// Copyright (C) 2026 PaxLabs Inc. GNU General Public License v3.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaxeerSDK = void 0;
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
const MarketClient_1 = require("./clients/MarketClient");
const FactoryClient_1 = require("./clients/FactoryClient");
const abi_1 = require("./abi");
const config_1 = require("./config");
const utils_1 = require("./utils");
class PaxeerSDK {
    config;
    provider;
    factory;
    signer = null;
    marketClients = new Map();
    constructor(providerOrSigner, config = {}) {
        this.config = (0, config_1.createConfig)(config);
        // Setup provider/signer
        if (typeof providerOrSigner === 'string') {
            // Private key provided
            this.provider = new ethers_1.ethers.JsonRpcProvider(this.config.network.rpcUrl);
            this.signer = new ethers_1.Wallet(providerOrSigner, this.provider);
        }
        else if ('getAddress' in providerOrSigner) {
            // Signer provided
            this.signer = providerOrSigner;
            this.provider = providerOrSigner.provider;
        }
        else {
            // Provider provided (read-only)
            this.provider = providerOrSigner;
        }
        // Initialize factory client
        this.factory = new FactoryClient_1.FactoryClient(this.config.contracts.factory, this.config.contracts.factoryManager, this.signer ?? this.provider);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Static Factory Methods
    // ═══════════════════════════════════════════════════════════════════════════
    static fromPrivateKey(privateKey, config = {}) {
        return new PaxeerSDK(privateKey, config);
    }
    static fromProvider(provider, config = {}) {
        return new PaxeerSDK(provider, config);
    }
    static fromSigner(signer, config = {}) {
        return new PaxeerSDK(signer, config);
    }
    static readOnly(config = {}) {
        const fullConfig = (0, config_1.createConfig)(config);
        const provider = new ethers_1.ethers.JsonRpcProvider(fullConfig.network.rpcUrl);
        return new PaxeerSDK(provider, config);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Market Client Management
    // ═══════════════════════════════════════════════════════════════════════════
    getMarket(marketAddress) {
        (0, utils_1.validateAddress)(marketAddress, 'Market address');
        const address = ethers_1.ethers.getAddress(marketAddress);
        if (!this.marketClients.has(address)) {
            this.marketClients.set(address, new MarketClient_1.MarketClient(address, this.signer ?? this.provider));
        }
        return this.marketClients.get(address);
    }
    async getMarketBySymbol(symbol) {
        const address = await this.factory.getMarketBySymbol(symbol);
        if (address === ethers_1.ethers.ZeroAddress) {
            throw new Error(`Market not found for symbol: ${symbol}`);
        }
        return this.getMarket(address);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Account Information
    // ═══════════════════════════════════════════════════════════════════════════
    async getSignerAddress() {
        if (!this.signer) {
            throw new Error('No signer available');
        }
        return this.signer.getAddress();
    }
    async getNativeBalance(address) {
        const addr = address ?? await this.getSignerAddress();
        return this.provider.getBalance(addr);
    }
    async getTokenBalance(tokenAddress, userAddress) {
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        const addr = userAddress ?? await this.getSignerAddress();
        const token = new ethers_1.ethers.Contract(tokenAddress, abi_1.ERC20_ABI, this.provider);
        return token.balanceOf(addr);
    }
    async getUSDCBalance(userAddress) {
        return this.getTokenBalance(this.config.contracts.stablecoins.USDC, userAddress);
    }
    async getUSDTBalance(userAddress) {
        return this.getTokenBalance(this.config.contracts.stablecoins.USDT, userAddress);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Token Approvals
    // ═══════════════════════════════════════════════════════════════════════════
    async approveToken(tokenAddress, spenderAddress, amount) {
        this.requireSigner();
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        (0, utils_1.validateAddress)(spenderAddress, 'Spender address');
        const amountBn = typeof amount === 'bigint' ? amount : (0, utils_1.parseUSD)(amount.toString());
        const token = new ethers_1.ethers.Contract(tokenAddress, abi_1.ERC20_ABI, this.signer);
        try {
            const tx = await token.approve(spenderAddress, amountBn);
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
    async approveUSDC(spenderAddress, amount) {
        return this.approveToken(this.config.contracts.stablecoins.USDC, spenderAddress, amount);
    }
    async approveUSDT(spenderAddress, amount) {
        return this.approveToken(this.config.contracts.stablecoins.USDT, spenderAddress, amount);
    }
    async getAllowance(tokenAddress, spenderAddress, userAddress) {
        (0, utils_1.validateAddress)(tokenAddress, 'Token address');
        (0, utils_1.validateAddress)(spenderAddress, 'Spender address');
        const addr = userAddress ?? await this.getSignerAddress();
        const token = new ethers_1.ethers.Contract(tokenAddress, abi_1.ERC20_ABI, this.provider);
        return token.allowance(addr, spenderAddress);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Market Discovery
    // ═══════════════════════════════════════════════════════════════════════════
    async getAllMarkets() {
        return this.factory.getAllMarkets();
    }
    async getMarketCount() {
        return this.factory.getMarketCount();
    }
    async getMarketInfo(marketAddress) {
        return this.factory.getMarketInfo(marketAddress);
    }
    async getAllMarketsInfo() {
        const addresses = await this.getAllMarkets();
        const infos = await Promise.all(addresses.map(addr => this.getMarketInfo(addr)));
        return infos;
    }
    async getMyMarkets() {
        const myAddress = await this.getSignerAddress();
        return this.factory.getMarketsByCreator(myAddress);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Quick Trading Methods
    // ═══════════════════════════════════════════════════════════════════════════
    async createMarket(name, symbol, collateral) {
        const collateralAddress = typeof collateral === 'string'
            ? collateral
            : this.config.contracts.stablecoins[collateral];
        const { result, marketAddress } = await this.factory.createMarket(name, symbol, collateralAddress);
        let market;
        if (marketAddress && result.status === 'success') {
            market = this.getMarket(marketAddress);
        }
        return { result, marketAddress, market };
    }
    async depositAndOpenLong(marketAddress, depositAmount, margin, leverageBps) {
        const market = this.getMarket(marketAddress);
        // Approve if needed
        const collateralToken = await market.getCollateralToken();
        const depositAmountBn = typeof depositAmount === 'bigint' ? depositAmount : (0, utils_1.parseUSD)(depositAmount.toString());
        const allowance = await this.getAllowance(collateralToken, marketAddress);
        if (allowance < depositAmountBn) {
            await this.approveToken(collateralToken, marketAddress, depositAmountBn);
        }
        // Deposit
        const depositResult = await market.deposit(depositAmountBn);
        if (depositResult.status !== 'success') {
            return { deposit: depositResult, position: { hash: '', status: 'failed', error: 'Deposit failed' } };
        }
        // Open position
        const positionResult = await market.openLong(margin, leverageBps);
        return { deposit: depositResult, position: positionResult };
    }
    async depositAndOpenShort(marketAddress, depositAmount, margin, leverageBps) {
        const market = this.getMarket(marketAddress);
        // Approve if needed
        const collateralToken = await market.getCollateralToken();
        const depositAmountBn = typeof depositAmount === 'bigint' ? depositAmount : (0, utils_1.parseUSD)(depositAmount.toString());
        const allowance = await this.getAllowance(collateralToken, marketAddress);
        if (allowance < depositAmountBn) {
            await this.approveToken(collateralToken, marketAddress, depositAmountBn);
        }
        // Deposit
        const depositResult = await market.deposit(depositAmountBn);
        if (depositResult.status !== 'success') {
            return { deposit: depositResult, position: { hash: '', status: 'failed', error: 'Deposit failed' } };
        }
        // Open position
        const positionResult = await market.openShort(margin, leverageBps);
        return { deposit: depositResult, position: positionResult };
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Transaction Execution
    // ═══════════════════════════════════════════════════════════════════════════
    async sendTransaction(txRequest) {
        this.requireSigner();
        try {
            const tx = await this.signer.sendTransaction({
                to: txRequest.to,
                data: txRequest.data,
                value: txRequest.value ?? 0n,
                gasLimit: txRequest.gasLimit ?? this.config.defaultGasLimit,
                nonce: txRequest.nonce,
                chainId: txRequest.chainId ?? this.config.network.chainId
            });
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
    async signTransaction(txRequest) {
        this.requireSigner();
        const nonce = txRequest.nonce ?? await this.provider.getTransactionCount(await this.getSignerAddress());
        const feeData = await this.provider.getFeeData();
        const tx = ethers_1.ethers.Transaction.from({
            to: txRequest.to,
            data: txRequest.data,
            value: txRequest.value ?? 0n,
            gasLimit: txRequest.gasLimit ?? this.config.defaultGasLimit,
            nonce,
            chainId: txRequest.chainId ?? this.config.network.chainId,
            maxFeePerGas: txRequest.maxFeePerGas ?? feeData.maxFeePerGas ?? undefined,
            maxPriorityFeePerGas: txRequest.maxPriorityFeePerGas ?? feeData.maxPriorityFeePerGas ?? undefined,
            type: 2
        });
        return this.signer.signTransaction(tx);
    }
    async broadcastSignedTransaction(signedTx) {
        try {
            const tx = await this.provider.broadcastTransaction(signedTx);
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
    // Gas Estimation
    // ═══════════════════════════════════════════════════════════════════════════
    async estimateGas(txRequest) {
        return this.provider.estimateGas({
            to: txRequest.to,
            data: txRequest.data,
            value: txRequest.value ?? 0n
        });
    }
    async getGasPrice() {
        const feeData = await this.provider.getFeeData();
        return {
            gasPrice: feeData.gasPrice ?? 0n,
            maxFeePerGas: feeData.maxFeePerGas,
            maxPriorityFeePerGas: feeData.maxPriorityFeePerGas
        };
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Collateral Token Helpers
    // ═══════════════════════════════════════════════════════════════════════════
    getCollateralAddress(collateral) {
        return this.config.contracts.stablecoins[collateral];
    }
    isUSDC(tokenAddress) {
        return ethers_1.ethers.getAddress(tokenAddress) === ethers_1.ethers.getAddress(this.config.contracts.stablecoins.USDC);
    }
    isUSDT(tokenAddress) {
        return ethers_1.ethers.getAddress(tokenAddress) === ethers_1.ethers.getAddress(this.config.contracts.stablecoins.USDT);
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Network Information
    // ═══════════════════════════════════════════════════════════════════════════
    async getBlockNumber() {
        return this.provider.getBlockNumber();
    }
    async getChainId() {
        const network = await this.provider.getNetwork();
        return network.chainId;
    }
    getNetworkConfig() {
        return this.config.network;
    }
    getContractAddresses() {
        return this.config.contracts;
    }
    // ═══════════════════════════════════════════════════════════════════════════
    // Private Helpers
    // ═══════════════════════════════════════════════════════════════════════════
    requireSigner() {
        if (!this.signer) {
            throw new Error('Signer required for write operations. Initialize SDK with private key or signer.');
        }
    }
    hasSigner() {
        return this.signer !== null;
    }
    getProvider() {
        return this.provider;
    }
    getSigner() {
        return this.signer;
    }
}
exports.PaxeerSDK = PaxeerSDK;
//# sourceMappingURL=PaxeerSDK.js.map