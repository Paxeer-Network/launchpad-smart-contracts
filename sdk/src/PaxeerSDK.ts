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


import { ethers, Wallet, Provider, Signer, TransactionResponse } from 'ethers';
import { MarketClient } from './clients/MarketClient';
import { FactoryClient } from './clients/FactoryClient';
import { ERC20_ABI } from './abi';
import { DEFAULT_CONFIG, createConfig } from './config';
import {
  SDKConfig,
  TransactionRequest,
  TransactionResult,
  MarketInfo,
  Collateral
} from './types';
import {
  validateAddress,
  parseUSD,
  formatUSD,
  parseContractError
} from './utils';

export class PaxeerSDK {
  public readonly config: SDKConfig;
  public readonly provider: Provider;
  public readonly factory: FactoryClient;
  
  private signer: Signer | null = null;
  private marketClients: Map<string, MarketClient> = new Map();

  constructor(
    providerOrSigner: Provider | Signer | string,
    config: Partial<SDKConfig> = {}
  ) {
    this.config = createConfig(config);
    
    // Setup provider/signer
    if (typeof providerOrSigner === 'string') {
      // Private key provided
      this.provider = new ethers.JsonRpcProvider(this.config.network.rpcUrl);
      this.signer = new Wallet(providerOrSigner, this.provider);
    } else if ('getAddress' in providerOrSigner) {
      // Signer provided
      this.signer = providerOrSigner as Signer;
      this.provider = (providerOrSigner as Signer).provider!;
    } else {
      // Provider provided (read-only)
      this.provider = providerOrSigner as Provider;
    }
    
    // Initialize factory client
    this.factory = new FactoryClient(
      this.config.contracts.factory,
      this.config.contracts.factoryManager,
      this.signer ?? this.provider
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Static Factory Methods
  // ═══════════════════════════════════════════════════════════════════════════

  static fromPrivateKey(privateKey: string, config: Partial<SDKConfig> = {}): PaxeerSDK {
    return new PaxeerSDK(privateKey, config);
  }

  static fromProvider(provider: Provider, config: Partial<SDKConfig> = {}): PaxeerSDK {
    return new PaxeerSDK(provider, config);
  }

  static fromSigner(signer: Signer, config: Partial<SDKConfig> = {}): PaxeerSDK {
    return new PaxeerSDK(signer, config);
  }

  static readOnly(config: Partial<SDKConfig> = {}): PaxeerSDK {
    const fullConfig = createConfig(config);
    const provider = new ethers.JsonRpcProvider(fullConfig.network.rpcUrl);
    return new PaxeerSDK(provider, config);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Market Client Management
  // ═══════════════════════════════════════════════════════════════════════════

  getMarket(marketAddress: string): MarketClient {
    validateAddress(marketAddress, 'Market address');
    const address = ethers.getAddress(marketAddress);
    
    if (!this.marketClients.has(address)) {
      this.marketClients.set(
        address,
        new MarketClient(address, this.signer ?? this.provider)
      );
    }
    
    return this.marketClients.get(address)!;
  }

  async getMarketBySymbol(symbol: string): Promise<MarketClient> {
    const address = await this.factory.getMarketBySymbol(symbol);
    if (address === ethers.ZeroAddress) {
      throw new Error(`Market not found for symbol: ${symbol}`);
    }
    return this.getMarket(address);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Account Information
  // ═══════════════════════════════════════════════════════════════════════════

  async getSignerAddress(): Promise<string> {
    if (!this.signer) {
      throw new Error('No signer available');
    }
    return this.signer.getAddress();
  }

  async getNativeBalance(address?: string): Promise<bigint> {
    const addr = address ?? await this.getSignerAddress();
    return this.provider.getBalance(addr);
  }

  async getTokenBalance(tokenAddress: string, userAddress?: string): Promise<bigint> {
    validateAddress(tokenAddress, 'Token address');
    const addr = userAddress ?? await this.getSignerAddress();
    const token = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
    return token.balanceOf(addr);
  }

  async getUSDCBalance(userAddress?: string): Promise<bigint> {
    return this.getTokenBalance(this.config.contracts.stablecoins.USDC, userAddress);
  }

  async getUSDTBalance(userAddress?: string): Promise<bigint> {
    return this.getTokenBalance(this.config.contracts.stablecoins.USDT, userAddress);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Token Approvals
  // ═══════════════════════════════════════════════════════════════════════════

  async approveToken(
    tokenAddress: string,
    spenderAddress: string,
    amount: bigint | string | number
  ): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(tokenAddress, 'Token address');
    validateAddress(spenderAddress, 'Spender address');
    
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    const token = new ethers.Contract(tokenAddress, ERC20_ABI, this.signer);
    
    try {
      const tx: TransactionResponse = await token.approve(spenderAddress, amountBn);
      const receipt = await tx.wait();
      
      return {
        hash: tx.hash,
        blockNumber: receipt?.blockNumber,
        gasUsed: receipt?.gasUsed,
        status: receipt?.status === 1 ? 'success' : 'failed'
      };
    } catch (error) {
      return {
        hash: '',
        status: 'failed',
        error: parseContractError(error)
      };
    }
  }

  async approveUSDC(spenderAddress: string, amount: bigint | string | number): Promise<TransactionResult> {
    return this.approveToken(this.config.contracts.stablecoins.USDC, spenderAddress, amount);
  }

  async approveUSDT(spenderAddress: string, amount: bigint | string | number): Promise<TransactionResult> {
    return this.approveToken(this.config.contracts.stablecoins.USDT, spenderAddress, amount);
  }

  async getAllowance(tokenAddress: string, spenderAddress: string, userAddress?: string): Promise<bigint> {
    validateAddress(tokenAddress, 'Token address');
    validateAddress(spenderAddress, 'Spender address');
    
    const addr = userAddress ?? await this.getSignerAddress();
    const token = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
    return token.allowance(addr, spenderAddress);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Market Discovery
  // ═══════════════════════════════════════════════════════════════════════════

  async getAllMarkets(): Promise<string[]> {
    return this.factory.getAllMarkets();
  }

  async getMarketCount(): Promise<number> {
    return this.factory.getMarketCount();
  }

  async getMarketInfo(marketAddress: string): Promise<MarketInfo> {
    return this.factory.getMarketInfo(marketAddress);
  }

  async getAllMarketsInfo(): Promise<MarketInfo[]> {
    const addresses = await this.getAllMarkets();
    const infos = await Promise.all(
      addresses.map(addr => this.getMarketInfo(addr))
    );
    return infos;
  }

  async getMyMarkets(): Promise<string[]> {
    const myAddress = await this.getSignerAddress();
    return this.factory.getMarketsByCreator(myAddress);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Quick Trading Methods
  // ═══════════════════════════════════════════════════════════════════════════

  async createMarket(
    name: string,
    symbol: string,
    collateral: Collateral | string
  ): Promise<{ result: TransactionResult; marketAddress?: string; market?: MarketClient }> {
    const collateralAddress = typeof collateral === 'string' 
      ? collateral 
      : this.config.contracts.stablecoins[collateral];
    
    const { result, marketAddress } = await this.factory.createMarket(name, symbol, collateralAddress);
    
    let market: MarketClient | undefined;
    if (marketAddress && result.status === 'success') {
      market = this.getMarket(marketAddress);
    }
    
    return { result, marketAddress, market };
  }

  async depositAndOpenLong(
    marketAddress: string,
    depositAmount: bigint | string | number,
    margin: bigint | string | number,
    leverageBps: number
  ): Promise<{ deposit: TransactionResult; position: TransactionResult }> {
    const market = this.getMarket(marketAddress);
    
    // Approve if needed
    const collateralToken = await market.getCollateralToken();
    const depositAmountBn = typeof depositAmount === 'bigint' ? depositAmount : parseUSD(depositAmount.toString());
    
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

  async depositAndOpenShort(
    marketAddress: string,
    depositAmount: bigint | string | number,
    margin: bigint | string | number,
    leverageBps: number
  ): Promise<{ deposit: TransactionResult; position: TransactionResult }> {
    const market = this.getMarket(marketAddress);
    
    // Approve if needed
    const collateralToken = await market.getCollateralToken();
    const depositAmountBn = typeof depositAmount === 'bigint' ? depositAmount : parseUSD(depositAmount.toString());
    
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

  async sendTransaction(txRequest: TransactionRequest): Promise<TransactionResult> {
    this.requireSigner();
    
    try {
      const tx = await this.signer!.sendTransaction({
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
    } catch (error) {
      return {
        hash: '',
        status: 'failed',
        error: parseContractError(error)
      };
    }
  }

  async signTransaction(txRequest: TransactionRequest): Promise<string> {
    this.requireSigner();
    
    const nonce = txRequest.nonce ?? await this.provider.getTransactionCount(await this.getSignerAddress());
    const feeData = await this.provider.getFeeData();
    
    const tx = ethers.Transaction.from({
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
    
    return this.signer!.signTransaction(tx);
  }

  async broadcastSignedTransaction(signedTx: string): Promise<TransactionResult> {
    try {
      const tx = await this.provider.broadcastTransaction(signedTx);
      const receipt = await tx.wait();
      
      return {
        hash: tx.hash,
        blockNumber: receipt?.blockNumber,
        gasUsed: receipt?.gasUsed,
        status: receipt?.status === 1 ? 'success' : 'failed'
      };
    } catch (error) {
      return {
        hash: '',
        status: 'failed',
        error: parseContractError(error)
      };
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Gas Estimation
  // ═══════════════════════════════════════════════════════════════════════════

  async estimateGas(txRequest: TransactionRequest): Promise<bigint> {
    return this.provider.estimateGas({
      to: txRequest.to,
      data: txRequest.data,
      value: txRequest.value ?? 0n
    });
  }

  async getGasPrice(): Promise<{ gasPrice: bigint; maxFeePerGas: bigint | null; maxPriorityFeePerGas: bigint | null }> {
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

  getCollateralAddress(collateral: Collateral): string {
    return this.config.contracts.stablecoins[collateral];
  }

  isUSDC(tokenAddress: string): boolean {
    return ethers.getAddress(tokenAddress) === ethers.getAddress(this.config.contracts.stablecoins.USDC);
  }

  isUSDT(tokenAddress: string): boolean {
    return ethers.getAddress(tokenAddress) === ethers.getAddress(this.config.contracts.stablecoins.USDT);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Network Information
  // ═══════════════════════════════════════════════════════════════════════════

  async getBlockNumber(): Promise<number> {
    return this.provider.getBlockNumber();
  }

  async getChainId(): Promise<bigint> {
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

  private requireSigner(): void {
    if (!this.signer) {
      throw new Error('Signer required for write operations. Initialize SDK with private key or signer.');
    }
  }

  hasSigner(): boolean {
    return this.signer !== null;
  }

  getProvider(): Provider {
    return this.provider;
  }

  getSigner(): Signer | null {
    return this.signer;
  }
}
