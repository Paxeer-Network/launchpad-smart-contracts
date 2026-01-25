import { Contract, Signer, Provider } from 'ethers';
import { MarketInfo, MarketStats, TransactionRequest, TransactionResult } from '../types';
export declare class FactoryClient {
    readonly factoryAddress: string;
    readonly managerAddress: string;
    private factoryContract;
    private managerContract;
    private signer;
    private provider;
    constructor(factoryAddress: string, managerAddress: string, providerOrSigner: Provider | Signer);
    getMarketCount(): Promise<number>;
    getAllMarkets(): Promise<string[]>;
    getMarketBySymbol(symbol: string): Promise<string>;
    getMarketByIndex(index: number): Promise<string>;
    isMarket(address: string): Promise<boolean>;
    getMarketCreator(marketAddress: string): Promise<string>;
    getMarketsByCreator(creatorAddress: string): Promise<string[]>;
    isAcceptedCollateral(tokenAddress: string): Promise<boolean>;
    getEventEmitter(): Promise<string>;
    getManager(): Promise<string>;
    getMarketInfo(marketAddress: string): Promise<MarketInfo>;
    getMarketStats(marketAddress: string): Promise<MarketStats>;
    getTreasury(): Promise<string>;
    getCreationFee(): Promise<bigint>;
    createMarket(name: string, symbol: string, collateralToken: string): Promise<{
        result: TransactionResult;
        marketAddress?: string;
    }>;
    addAcceptedCollateral(tokenAddress: string): Promise<TransactionResult>;
    removeAcceptedCollateral(tokenAddress: string): Promise<TransactionResult>;
    pauseMarket(marketAddress: string, isPaused: boolean): Promise<TransactionResult>;
    setMarketFees(marketAddress: string, protocolFeeBps: number, creatorFeeBps: number): Promise<TransactionResult>;
    setMaxLeverage(marketAddress: string, maxLeverageBps: number): Promise<TransactionResult>;
    withdrawProtocolFees(marketAddress: string, recipient: string): Promise<TransactionResult>;
    withdrawCreatorFees(marketAddress: string, recipient: string): Promise<TransactionResult>;
    buildCreateMarketTx(name: string, symbol: string, collateralToken: string): TransactionRequest;
    buildAddCollateralTx(tokenAddress: string): TransactionRequest;
    buildPauseMarketTx(marketAddress: string, isPaused: boolean): TransactionRequest;
    private requireSigner;
    getFactoryContract(): Contract;
    getManagerContract(): Contract;
}
//# sourceMappingURL=FactoryClient.d.ts.map