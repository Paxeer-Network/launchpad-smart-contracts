import { BigNumberish, BytesLike } from 'ethers';
export interface NetworkConfig {
    chainId: number;
    rpcUrl: string;
    name: string;
    explorerUrl?: string;
}
export interface ContractAddresses {
    factory: string;
    factoryManager: string;
    eventEmitter: string;
    stablecoins: {
        USDC: string;
        USDT: string;
    };
}
export interface SDKConfig {
    network: NetworkConfig;
    contracts: ContractAddresses;
    defaultGasLimit?: bigint;
    defaultDeadlineSeconds?: number;
}
export interface Position {
    size: bigint;
    margin: bigint;
    entryNotional: bigint;
    entryPrice: bigint;
    leverageBps: bigint;
    lastUpdateTime: bigint;
    isLeveraged: boolean;
}
export interface PositionInfo {
    size: bigint;
    margin: bigint;
    entryPrice: bigint;
    markPrice: bigint;
    unrealizedPnl: bigint;
    marginRatioBps: bigint;
    leverageBps: bigint;
    isLong: boolean;
    isLeveraged: boolean;
}
export interface PnLResult {
    pnl: bigint;
    marginRatioBps: bigint;
}
export interface MarketInfo {
    address: string;
    name: string;
    symbol: string;
    markPrice: bigint;
    collateralToken: string;
    creator: string;
}
export interface MarketStats {
    markPrice: bigint;
    totalLongSize: bigint;
    totalShortSize: bigint;
    openInterestUsd: bigint;
    insuranceFund: bigint;
    totalDeposits: bigint;
}
export interface VaultState {
    totalDeposits: bigint;
    protocolFees: bigint;
    creatorFees: bigint;
    insuranceReserve: bigint;
}
export interface UserBalance {
    deposited: bigint;
    locked: bigint;
    available: bigint;
}
export interface TransactionRequest {
    to: string;
    data: string;
    value?: bigint;
    gasLimit?: bigint;
    gasPrice?: bigint;
    maxFeePerGas?: bigint;
    maxPriorityFeePerGas?: bigint;
    nonce?: number;
    chainId?: number;
}
export interface SignedTransaction {
    rawTransaction: string;
    hash: string;
}
export interface TransactionResult {
    hash: string;
    blockNumber?: number;
    gasUsed?: bigint;
    status: 'pending' | 'success' | 'failed';
    error?: string;
}
export interface OpenPositionParams {
    marketAddress: string;
    margin: BigNumberish;
    leverageBps: number;
    isLong: boolean;
    autoPostAmount?: BigNumberish;
    deadline?: number;
    signature?: BytesLike;
}
export interface ClosePositionParams {
    marketAddress: string;
    closePercentBps?: number;
}
export interface AddMarginParams {
    marketAddress: string;
    amount: BigNumberish;
}
export interface DepositParams {
    marketAddress: string;
    amount: BigNumberish;
}
export interface WithdrawParams {
    marketAddress: string;
    amount: BigNumberish;
}
export interface ApprovalParams {
    tokenAddress: string;
    spenderAddress: string;
    amount: BigNumberish;
}
export interface CreateMarketParams {
    name: string;
    symbol: string;
    collateralToken: string;
}
export interface MarketCreatedEvent {
    market: string;
    name: string;
    symbol: string;
    collateral: string;
    creator: string;
    index: bigint;
}
export type TransactionCallback = (tx: TransactionResult) => void;
export type ErrorCallback = (error: Error) => void;
export declare enum Collateral {
    USDC = "USDC",
    USDT = "USDT"
}
export declare enum OrderSide {
    Long = "long",
    Short = "short"
}
export declare enum PositionStatus {
    None = "none",
    Open = "open",
    Liquidatable = "liquidatable"
}
export declare const BPS = 10000n;
export declare const ONE: bigint;
export declare const STABLECOIN_DECIMALS = 6;
export declare const MAX_LEVERAGE_BPS = 100000;
export declare const MIN_LEVERAGE_BPS = 10000;
//# sourceMappingURL=index.d.ts.map