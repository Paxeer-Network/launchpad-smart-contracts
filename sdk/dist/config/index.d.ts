import { NetworkConfig, ContractAddresses, SDKConfig } from '../types';
export declare const PAXEER_MAINNET: NetworkConfig;
export declare const MAINNET_CONTRACTS: ContractAddresses;
export declare const DEFAULT_CONFIG: SDKConfig;
export declare const TRADING_CONSTANTS: {
    BPS: bigint;
    ONE: bigint;
    STABLECOIN_DECIMALS: number;
    MIN_MARGIN: bigint;
    MAX_LEVERAGE_BPS: number;
    MIN_LEVERAGE_BPS: number;
    DEFAULT_LEVERAGE_BPS: number;
    LIQUIDATION_THRESHOLD_BPS: number;
    PROTOCOL_FEE_BPS: number;
    CREATOR_FEE_BPS: number;
};
export declare function createConfig(overrides?: Partial<SDKConfig>): SDKConfig;
//# sourceMappingURL=index.d.ts.map