import { Provider, Signer } from 'ethers';
import { MarketClient } from './clients/MarketClient';
import { FactoryClient } from './clients/FactoryClient';
import { SDKConfig, TransactionRequest, TransactionResult, MarketInfo, Collateral } from './types';
export declare class PaxeerSDK {
    readonly config: SDKConfig;
    readonly provider: Provider;
    readonly factory: FactoryClient;
    private signer;
    private marketClients;
    constructor(providerOrSigner: Provider | Signer | string, config?: Partial<SDKConfig>);
    static fromPrivateKey(privateKey: string, config?: Partial<SDKConfig>): PaxeerSDK;
    static fromProvider(provider: Provider, config?: Partial<SDKConfig>): PaxeerSDK;
    static fromSigner(signer: Signer, config?: Partial<SDKConfig>): PaxeerSDK;
    static readOnly(config?: Partial<SDKConfig>): PaxeerSDK;
    getMarket(marketAddress: string): MarketClient;
    getMarketBySymbol(symbol: string): Promise<MarketClient>;
    getSignerAddress(): Promise<string>;
    getNativeBalance(address?: string): Promise<bigint>;
    getTokenBalance(tokenAddress: string, userAddress?: string): Promise<bigint>;
    getUSDCBalance(userAddress?: string): Promise<bigint>;
    getUSDTBalance(userAddress?: string): Promise<bigint>;
    approveToken(tokenAddress: string, spenderAddress: string, amount: bigint | string | number): Promise<TransactionResult>;
    approveUSDC(spenderAddress: string, amount: bigint | string | number): Promise<TransactionResult>;
    approveUSDT(spenderAddress: string, amount: bigint | string | number): Promise<TransactionResult>;
    getAllowance(tokenAddress: string, spenderAddress: string, userAddress?: string): Promise<bigint>;
    getAllMarkets(): Promise<string[]>;
    getMarketCount(): Promise<number>;
    getMarketInfo(marketAddress: string): Promise<MarketInfo>;
    getAllMarketsInfo(): Promise<MarketInfo[]>;
    getMyMarkets(): Promise<string[]>;
    createMarket(name: string, symbol: string, collateral: Collateral | string): Promise<{
        result: TransactionResult;
        marketAddress?: string;
        market?: MarketClient;
    }>;
    depositAndOpenLong(marketAddress: string, depositAmount: bigint | string | number, margin: bigint | string | number, leverageBps: number): Promise<{
        deposit: TransactionResult;
        position: TransactionResult;
    }>;
    depositAndOpenShort(marketAddress: string, depositAmount: bigint | string | number, margin: bigint | string | number, leverageBps: number): Promise<{
        deposit: TransactionResult;
        position: TransactionResult;
    }>;
    sendTransaction(txRequest: TransactionRequest): Promise<TransactionResult>;
    signTransaction(txRequest: TransactionRequest): Promise<string>;
    broadcastSignedTransaction(signedTx: string): Promise<TransactionResult>;
    estimateGas(txRequest: TransactionRequest): Promise<bigint>;
    getGasPrice(): Promise<{
        gasPrice: bigint;
        maxFeePerGas: bigint | null;
        maxPriorityFeePerGas: bigint | null;
    }>;
    getCollateralAddress(collateral: Collateral): string;
    isUSDC(tokenAddress: string): boolean;
    isUSDT(tokenAddress: string): boolean;
    getBlockNumber(): Promise<number>;
    getChainId(): Promise<bigint>;
    getNetworkConfig(): import("./types").NetworkConfig;
    getContractAddresses(): import("./types").ContractAddresses;
    private requireSigner;
    hasSigner(): boolean;
    getProvider(): Provider;
    getSigner(): Signer | null;
}
//# sourceMappingURL=PaxeerSDK.d.ts.map