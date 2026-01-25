import { BigNumberish } from 'ethers';
export declare function parseUSD(amount: string | number): bigint;
export declare function formatUSD(amount: BigNumberish): string;
export declare function parseAmount(amount: string | number, decimals?: number): bigint;
export declare function formatAmount(amount: BigNumberish, decimals?: number): string;
export declare function formatPrice(price: BigNumberish): string;
export declare function parsePrice(price: string | number): bigint;
export declare function leverageToMultiplier(leverageBps: number): number;
export declare function multiplierToLeverageBps(multiplier: number): number;
export declare function validateLeverage(leverageBps: number): void;
export declare function calculateNotional(margin: bigint, leverageBps: number): bigint;
export declare function calculateMarginRatio(margin: bigint, notional: bigint): number;
export declare function isLiquidatable(marginRatioBps: number): boolean;
export declare function calculatePnL(size: bigint, entryPrice: bigint, exitPrice: bigint, isLong: boolean): bigint;
export declare function calculateFees(notional: bigint, protocolFeeBps?: number, creatorFeeBps?: number): {
    protocolFee: bigint;
    creatorFee: bigint;
    totalFee: bigint;
};
export declare function getDeadline(seconds?: number): number;
export declare function isDeadlineExpired(deadline: number): boolean;
export declare function isValidAddress(address: string): boolean;
export declare function validateAddress(address: string, name?: string): void;
export declare function checksumAddress(address: string): string;
export declare function encodeEmptySignature(): string;
export declare function estimateGasWithBuffer(estimatedGas: bigint, bufferPercent?: number): Promise<bigint>;
export declare function parseContractError(error: unknown): string;
export declare function retry<T>(fn: () => Promise<T>, maxAttempts?: number, delayMs?: number): Promise<T>;
//# sourceMappingURL=index.d.ts.map