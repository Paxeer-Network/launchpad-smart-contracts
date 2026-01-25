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


import { ethers, Contract, Signer, Provider, TransactionResponse } from 'ethers';
import { PAXEER_FACTORY_ABI, FACTORY_MANAGER_ABI } from '../abi';
import {
  MarketInfo,
  MarketStats,
  TransactionRequest,
  TransactionResult,
  MarketCreatedEvent
} from '../types';
import { validateAddress, parseContractError } from '../utils';

export class FactoryClient {
  public readonly factoryAddress: string;
  public readonly managerAddress: string;
  
  private factoryContract: Contract;
  private managerContract: Contract;
  private signer: Signer | null = null;
  private provider: Provider;

  constructor(
    factoryAddress: string,
    managerAddress: string,
    providerOrSigner: Provider | Signer
  ) {
    validateAddress(factoryAddress, 'Factory address');
    validateAddress(managerAddress, 'Manager address');
    
    this.factoryAddress = ethers.getAddress(factoryAddress);
    this.managerAddress = ethers.getAddress(managerAddress);

    if ('getAddress' in providerOrSigner) {
      this.signer = providerOrSigner as Signer;
      this.provider = (providerOrSigner as Signer).provider!;
      this.factoryContract = new Contract(this.factoryAddress, PAXEER_FACTORY_ABI, this.signer);
      this.managerContract = new Contract(this.managerAddress, FACTORY_MANAGER_ABI, this.signer);
    } else {
      this.provider = providerOrSigner as Provider;
      this.factoryContract = new Contract(this.factoryAddress, PAXEER_FACTORY_ABI, this.provider);
      this.managerContract = new Contract(this.managerAddress, FACTORY_MANAGER_ABI, this.provider);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Read Methods - Factory
  // ═══════════════════════════════════════════════════════════════════════════

  async getMarketCount(): Promise<number> {
    const count = await this.factoryContract.getMarketCount();
    return Number(count);
  }

  async getAllMarkets(): Promise<string[]> {
    return this.factoryContract.getAllMarkets();
  }

  async getMarketBySymbol(symbol: string): Promise<string> {
    return this.factoryContract.symbolToMarket(symbol);
  }

  async getMarketByIndex(index: number): Promise<string> {
    return this.factoryContract.markets(index);
  }

  async isMarket(address: string): Promise<boolean> {
    validateAddress(address, 'Market address');
    return this.factoryContract.isMarket(address);
  }

  async getMarketCreator(marketAddress: string): Promise<string> {
    validateAddress(marketAddress, 'Market address');
    return this.factoryContract.marketCreator(marketAddress);
  }

  async getMarketsByCreator(creatorAddress: string): Promise<string[]> {
    validateAddress(creatorAddress, 'Creator address');
    return this.factoryContract.getMarketsByCreator(creatorAddress);
  }

  async isAcceptedCollateral(tokenAddress: string): Promise<boolean> {
    validateAddress(tokenAddress, 'Token address');
    return this.factoryContract.acceptedCollateral(tokenAddress);
  }

  async getEventEmitter(): Promise<string> {
    return this.factoryContract.eventEmitter();
  }

  async getManager(): Promise<string> {
    return this.factoryContract.manager();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Read Methods - Manager
  // ═══════════════════════════════════════════════════════════════════════════

  async getMarketInfo(marketAddress: string): Promise<MarketInfo> {
    validateAddress(marketAddress, 'Market address');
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

  async getMarketStats(marketAddress: string): Promise<MarketStats> {
    validateAddress(marketAddress, 'Market address');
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

  async getTreasury(): Promise<string> {
    return this.managerContract.treasury();
  }

  async getCreationFee(): Promise<bigint> {
    return this.managerContract.creationFee();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Write Methods - Market Creation
  // ═══════════════════════════════════════════════════════════════════════════

  async createMarket(
    name: string,
    symbol: string,
    collateralToken: string
  ): Promise<{ result: TransactionResult; marketAddress?: string }> {
    this.requireSigner();
    validateAddress(collateralToken, 'Collateral token');
    
    try {
      const tx: TransactionResponse = await this.factoryContract.createMarket(
        name,
        symbol,
        collateralToken
      );
      const receipt = await tx.wait();
      
      // Parse MarketCreated event to get new market address
      let marketAddress: string | undefined;
      if (receipt?.logs) {
        for (const log of receipt.logs) {
          try {
            const parsed = this.factoryContract.interface.parseLog({
              topics: log.topics as string[],
              data: log.data
            });
            if (parsed?.name === 'MarketCreated') {
              marketAddress = parsed.args.market;
              break;
            }
          } catch {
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
    } catch (error) {
      return {
        result: {
          hash: '',
          status: 'failed',
          error: parseContractError(error)
        }
      };
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Write Methods - Admin (Owner only)
  // ═══════════════════════════════════════════════════════════════════════════

  async addAcceptedCollateral(tokenAddress: string): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(tokenAddress, 'Token address');
    
    try {
      const tx: TransactionResponse = await this.factoryContract.addAcceptedCollateral(tokenAddress);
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

  async removeAcceptedCollateral(tokenAddress: string): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(tokenAddress, 'Token address');
    
    try {
      const tx: TransactionResponse = await this.factoryContract.removeAcceptedCollateral(tokenAddress);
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

  async pauseMarket(marketAddress: string, isPaused: boolean): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(marketAddress, 'Market address');
    
    try {
      const tx: TransactionResponse = await this.managerContract.pauseMarket(marketAddress, isPaused);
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

  async setMarketFees(
    marketAddress: string,
    protocolFeeBps: number,
    creatorFeeBps: number
  ): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(marketAddress, 'Market address');
    
    try {
      const tx: TransactionResponse = await this.managerContract.setMarketFees(
        marketAddress,
        protocolFeeBps,
        creatorFeeBps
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

  async setMaxLeverage(marketAddress: string, maxLeverageBps: number): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(marketAddress, 'Market address');
    
    try {
      const tx: TransactionResponse = await this.managerContract.setMaxLeverage(marketAddress, maxLeverageBps);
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

  async withdrawProtocolFees(marketAddress: string, recipient: string): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(marketAddress, 'Market address');
    validateAddress(recipient, 'Recipient address');
    
    try {
      const tx: TransactionResponse = await this.managerContract.withdrawProtocolFees(marketAddress, recipient);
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

  async withdrawCreatorFees(marketAddress: string, recipient: string): Promise<TransactionResult> {
    this.requireSigner();
    validateAddress(marketAddress, 'Market address');
    validateAddress(recipient, 'Recipient address');
    
    try {
      const tx: TransactionResponse = await this.managerContract.withdrawCreatorFees(marketAddress, recipient);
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
  // Transaction Building
  // ═══════════════════════════════════════════════════════════════════════════

  buildCreateMarketTx(
    name: string,
    symbol: string,
    collateralToken: string
  ): TransactionRequest {
    validateAddress(collateralToken, 'Collateral token');
    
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

  buildAddCollateralTx(tokenAddress: string): TransactionRequest {
    validateAddress(tokenAddress, 'Token address');
    const data = this.factoryContract.interface.encodeFunctionData('addAcceptedCollateral', [tokenAddress]);
    
    return {
      to: this.factoryAddress,
      data,
      value: 0n
    };
  }

  buildPauseMarketTx(marketAddress: string, isPaused: boolean): TransactionRequest {
    validateAddress(marketAddress, 'Market address');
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

  private requireSigner(): void {
    if (!this.signer) {
      throw new Error('Signer required for write operations');
    }
  }

  getFactoryContract(): Contract {
    return this.factoryContract;
  }

  getManagerContract(): Contract {
    return this.managerContract;
  }
}
