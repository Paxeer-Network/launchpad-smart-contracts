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


import { ethers, Contract, Signer, Provider, TransactionResponse, TransactionReceipt } from 'ethers';
import { MARKET_ABI, ERC20_ABI } from '../abi';
import {
  Position,
  PositionInfo,
  PnLResult,
  MarketStats,
  VaultState,
  UserBalance,
  TransactionRequest,
  TransactionResult
} from '../types';
import {
  parseUSD,
  formatUSD,
  formatPrice,
  validateLeverage,
  validateAddress,
  getDeadline,
  encodeEmptySignature,
  parseContractError
} from '../utils';

export class MarketClient {
  public readonly address: string;
  private contract: Contract;
  private collateralContract: Contract | null = null;
  private signer: Signer | null = null;
  private provider: Provider;

  constructor(
    marketAddress: string,
    providerOrSigner: Provider | Signer
  ) {
    validateAddress(marketAddress, 'Market address');
    this.address = ethers.getAddress(marketAddress);

    if ('getAddress' in providerOrSigner) {
      this.signer = providerOrSigner as Signer;
      this.provider = (providerOrSigner as Signer).provider!;
      this.contract = new Contract(this.address, MARKET_ABI, this.signer);
    } else {
      this.provider = providerOrSigner as Provider;
      this.contract = new Contract(this.address, MARKET_ABI, this.provider);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Read Methods - Market Info
  // ═══════════════════════════════════════════════════════════════════════════

  async getName(): Promise<string> {
    return this.contract.name();
  }

  async getSymbol(): Promise<string> {
    return this.contract.symbol();
  }

  async getCollateralToken(): Promise<string> {
    return this.contract.collateralToken();
  }

  async getCreator(): Promise<string> {
    return this.contract.creator();
  }

  async isPaused(): Promise<boolean> {
    return this.contract.isPaused();
  }

  async getMarkPrice(): Promise<bigint> {
    return this.contract.getMarkPrice();
  }

  async getMarketStats(): Promise<MarketStats> {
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

  async getVaultState(): Promise<VaultState> {
    const state = await this.contract.vaultState();
    return {
      totalDeposits: state[0],
      protocolFees: state[1],
      creatorFees: state[2],
      insuranceReserve: state[3]
    };
  }

  async getAmmState(): Promise<{ baseReserve: bigint; quoteReserve: bigint; k: bigint }> {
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

  async getPosition(userAddress: string): Promise<Position> {
    validateAddress(userAddress, 'User address');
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

  async getPositionInfo(userAddress: string): Promise<PositionInfo> {
    validateAddress(userAddress, 'User address');
    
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

  async getPositionPnl(userAddress: string): Promise<PnLResult> {
    validateAddress(userAddress, 'User address');
    const result = await this.contract.getPositionPnl(userAddress);
    return {
      pnl: result[0],
      marginRatioBps: result[1]
    };
  }

  async getFreeCollateral(userAddress: string): Promise<bigint> {
    validateAddress(userAddress, 'User address');
    return this.contract.getFreeCollateral(userAddress);
  }

  async getUserBalance(userAddress: string): Promise<UserBalance> {
    validateAddress(userAddress, 'User address');
    const balance = await this.contract.userBalances(userAddress);
    const free = await this.getFreeCollateral(userAddress);
    return {
      deposited: balance[0],
      locked: balance[1],
      available: free
    };
  }

  async isLiquidatable(userAddress: string): Promise<boolean> {
    validateAddress(userAddress, 'User address');
    return this.contract.isLiquidatable(userAddress);
  }

  async hasPosition(userAddress: string): Promise<boolean> {
    const position = await this.getPosition(userAddress);
    return position.size !== 0n;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Write Methods - Collateral Management
  // ═══════════════════════════════════════════════════════════════════════════

  async deposit(amount: bigint | string | number): Promise<TransactionResult> {
    this.requireSigner();
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    
    try {
      const tx: TransactionResponse = await this.contract.deposit(amountBn);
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

  async withdraw(amount: bigint | string | number): Promise<TransactionResult> {
    this.requireSigner();
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    
    try {
      const tx: TransactionResponse = await this.contract.withdraw(amountBn);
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
  // Write Methods - Trading
  // ═══════════════════════════════════════════════════════════════════════════

  async openLong(
    margin: bigint | string | number,
    leverageBps: number,
    options: {
      autoPostAmount?: bigint;
      deadlineSeconds?: number;
      signature?: string;
    } = {}
  ): Promise<TransactionResult> {
    this.requireSigner();
    validateLeverage(leverageBps);
    
    const marginBn = typeof margin === 'bigint' ? margin : parseUSD(margin.toString());
    const autoPost = options.autoPostAmount ?? 0n;
    const deadline = options.deadlineSeconds ? getDeadline(options.deadlineSeconds) : 0;
    const signature = options.signature ?? encodeEmptySignature();
    
    try {
      const tx: TransactionResponse = await this.contract.openLeveragedLong(
        marginBn,
        leverageBps,
        autoPost,
        deadline,
        signature
      );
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

  async openShort(
    margin: bigint | string | number,
    leverageBps: number,
    options: {
      autoPostAmount?: bigint;
      deadlineSeconds?: number;
      signature?: string;
    } = {}
  ): Promise<TransactionResult> {
    this.requireSigner();
    validateLeverage(leverageBps);
    
    const marginBn = typeof margin === 'bigint' ? margin : parseUSD(margin.toString());
    const autoPost = options.autoPostAmount ?? 0n;
    const deadline = options.deadlineSeconds ? getDeadline(options.deadlineSeconds) : 0;
    const signature = options.signature ?? encodeEmptySignature();
    
    try {
      const tx: TransactionResponse = await this.contract.openLeveragedShort(
        marginBn,
        leverageBps,
        autoPost,
        deadline,
        signature
      );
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

  async addMargin(amount: bigint | string | number): Promise<TransactionResult> {
    this.requireSigner();
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    
    try {
      const tx: TransactionResponse = await this.contract.addMargin(amountBn);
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

  async closePosition(): Promise<TransactionResult> {
    this.requireSigner();
    
    try {
      const tx: TransactionResponse = await this.contract.closePosition();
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

  async closePositionPartial(closePercentBps: number): Promise<TransactionResult> {
    this.requireSigner();
    
    if (closePercentBps <= 0 || closePercentBps > 10000) {
      throw new Error('Close percentage must be between 1 and 10000 bps (0.01% - 100%)');
    }
    
    try {
      const tx: TransactionResponse = await this.contract.closePositionPartial(closePercentBps);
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

  async liquidate(userAddress: string): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(userAddress, 'User address');
    
    try {
      const tx: TransactionResponse = await this.contract.liquidate(userAddress);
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
  // Transaction Building (for backend signing)
  // ═══════════════════════════════════════════════════════════════════════════

  buildDepositTx(amount: bigint | string | number): TransactionRequest {
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    const data = this.contract.interface.encodeFunctionData('deposit', [amountBn]);
    
    return {
      to: this.address,
      data,
      value: 0n
    };
  }

  buildWithdrawTx(amount: bigint | string | number): TransactionRequest {
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    const data = this.contract.interface.encodeFunctionData('withdraw', [amountBn]);
    
    return {
      to: this.address,
      data,
      value: 0n
    };
  }

  buildOpenLongTx(
    margin: bigint | string | number,
    leverageBps: number,
    options: {
      autoPostAmount?: bigint;
      deadlineSeconds?: number;
      signature?: string;
    } = {}
  ): TransactionRequest {
    validateLeverage(leverageBps);
    
    const marginBn = typeof margin === 'bigint' ? margin : parseUSD(margin.toString());
    const autoPost = options.autoPostAmount ?? 0n;
    const deadline = options.deadlineSeconds ? getDeadline(options.deadlineSeconds) : 0;
    const signature = options.signature ?? encodeEmptySignature();
    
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

  buildOpenShortTx(
    margin: bigint | string | number,
    leverageBps: number,
    options: {
      autoPostAmount?: bigint;
      deadlineSeconds?: number;
      signature?: string;
    } = {}
  ): TransactionRequest {
    validateLeverage(leverageBps);
    
    const marginBn = typeof margin === 'bigint' ? margin : parseUSD(margin.toString());
    const autoPost = options.autoPostAmount ?? 0n;
    const deadline = options.deadlineSeconds ? getDeadline(options.deadlineSeconds) : 0;
    const signature = options.signature ?? encodeEmptySignature();
    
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

  buildAddMarginTx(amount: bigint | string | number): TransactionRequest {
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    const data = this.contract.interface.encodeFunctionData('addMargin', [amountBn]);
    
    return {
      to: this.address,
      data,
      value: 0n
    };
  }

  buildClosePositionTx(): TransactionRequest {
    const data = this.contract.interface.encodeFunctionData('closePosition', []);
    
    return {
      to: this.address,
      data,
      value: 0n
    };
  }

  buildClosePositionPartialTx(closePercentBps: number): TransactionRequest {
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

  buildLiquidateTx(userAddress: string): TransactionRequest {
    validateAddress(userAddress, 'User address');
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

  async getCollateralContract(): Promise<Contract> {
    if (!this.collateralContract) {
      const tokenAddress = await this.getCollateralToken();
      this.collateralContract = new Contract(
        tokenAddress,
        ERC20_ABI,
        this.signer ?? this.provider
      );
    }
    return this.collateralContract;
  }

  async getCollateralBalance(userAddress: string): Promise<bigint> {
    const token = await this.getCollateralContract();
    return token.balanceOf(userAddress);
  }

  async getCollateralAllowance(userAddress: string): Promise<bigint> {
    const token = await this.getCollateralContract();
    return token.allowance(userAddress, this.address);
  }

  async approveCollateral(amount: bigint | string | number): Promise<TransactionResult> {
    this.requireSigner();
    const token = await this.getCollateralContract();
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    
    try {
      const tx: TransactionResponse = await token.approve(this.address, amountBn);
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

  buildApproveCollateralTx(
    tokenAddress: string,
    amount: bigint | string | number
  ): TransactionRequest {
    const amountBn = typeof amount === 'bigint' ? amount : parseUSD(amount.toString());
    const iface = new ethers.Interface(ERC20_ABI);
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

  private requireSigner(): void {
    if (!this.signer) {
      throw new Error('Signer required for write operations');
    }
  }

  getContract(): Contract {
    return this.contract;
  }
}
