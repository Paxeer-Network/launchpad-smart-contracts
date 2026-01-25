import { Contract, Signer, Provider } from 'ethers';
import { Position, PositionInfo, PnLResult, MarketStats, VaultState, UserBalance, TransactionRequest, TransactionResult } from '../types';
export declare class MarketClient {
    readonly address: string;
    private contract;
    private collateralContract;
    private signer;
    private provider;
    constructor(marketAddress: string, providerOrSigner: Provider | Signer);
    getName(): Promise<string>;
    getSymbol(): Promise<string>;
    getCollateralToken(): Promise<string>;
    getCreator(): Promise<string>;
    isPaused(): Promise<boolean>;
    getMarkPrice(): Promise<bigint>;
    getMarketStats(): Promise<MarketStats>;
    getVaultState(): Promise<VaultState>;
    getAmmState(): Promise<{
        baseReserve: bigint;
        quoteReserve: bigint;
        k: bigint;
    }>;
    getPosition(userAddress: string): Promise<Position>;
    getPositionInfo(userAddress: string): Promise<PositionInfo>;
    getPositionPnl(userAddress: string): Promise<PnLResult>;
    getFreeCollateral(userAddress: string): Promise<bigint>;
    getUserBalance(userAddress: string): Promise<UserBalance>;
    isLiquidatable(userAddress: string): Promise<boolean>;
    hasPosition(userAddress: string): Promise<boolean>;
    deposit(amount: bigint | string | number): Promise<TransactionResult>;
    withdraw(amount: bigint | string | number): Promise<TransactionResult>;
    openLong(margin: bigint | string | number, leverageBps: number, options?: {
        autoPostAmount?: bigint;
        deadlineSeconds?: number;
        signature?: string;
    }): Promise<TransactionResult>;
    openShort(margin: bigint | string | number, leverageBps: number, options?: {
        autoPostAmount?: bigint;
        deadlineSeconds?: number;
        signature?: string;
    }): Promise<TransactionResult>;
    addMargin(amount: bigint | string | number): Promise<TransactionResult>;
    closePosition(): Promise<TransactionResult>;
    closePositionPartial(closePercentBps: number): Promise<TransactionResult>;
    liquidate(userAddress: string): Promise<TransactionResult>;
    buildDepositTx(amount: bigint | string | number): TransactionRequest;
    buildWithdrawTx(amount: bigint | string | number): TransactionRequest;
    buildOpenLongTx(margin: bigint | string | number, leverageBps: number, options?: {
        autoPostAmount?: bigint;
        deadlineSeconds?: number;
        signature?: string;
    }): TransactionRequest;
    buildOpenShortTx(margin: bigint | string | number, leverageBps: number, options?: {
        autoPostAmount?: bigint;
        deadlineSeconds?: number;
        signature?: string;
    }): TransactionRequest;
    buildAddMarginTx(amount: bigint | string | number): TransactionRequest;
    buildClosePositionTx(): TransactionRequest;
    buildClosePositionPartialTx(closePercentBps: number): TransactionRequest;
    buildLiquidateTx(userAddress: string): TransactionRequest;
    getCollateralContract(): Promise<Contract>;
    getCollateralBalance(userAddress: string): Promise<bigint>;
    getCollateralAllowance(userAddress: string): Promise<bigint>;
    approveCollateral(amount: bigint | string | number): Promise<TransactionResult>;
    buildApproveCollateralTx(tokenAddress: string, amount: bigint | string | number): TransactionRequest;
    private requireSigner;
    getContract(): Contract;
}
//# sourceMappingURL=MarketClient.d.ts.map