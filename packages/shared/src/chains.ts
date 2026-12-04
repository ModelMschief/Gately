export type ChainFamily = "evm" | "tron" | "ton" | "utxo";

export interface AssetConfig {
  symbol: string;
  name: string;
  contractAddress?: string;
  decimals: number;
  minInvoiceAmount: string;
  isNative?: boolean;
}

export interface ChainConfig {
  id: string;
  name: string;
  standard: string;
  badgeLabel: string;
  family: ChainFamily;
  nativeSymbol: string;
  pooledSupported: boolean;
  dedicatedSupported: boolean;
  requiredConfirmations: number;
  avgConfirmSeconds: number;
  accentColor: string;
  seoSlug: string;
  seoTitle: string;
  seoDescription: string;
  assets: AssetConfig[];
}

export const CHAIN_REGISTRY: ChainConfig[] = [
  {
    id: "bsc",
    name: "BNB Smart Chain",
    standard: "BEP20",
    badgeLabel: "BSC / BEP20",
    family: "evm",
    nativeSymbol: "BNB",
    pooledSupported: true,
    dedicatedSupported: true,
    requiredConfirmations: 5,
    avgConfirmSeconds: 15,
    accentColor: "#F0B90B",
    seoSlug: "accept-usdt-bep20",
    seoTitle: "Accept USDT BEP20, USDC & BNB Payments | Gately",
    seoDescription: "Accept USDT (BEP20), USDC, and BNB on BNB Smart Chain with 0.5% pooled fees from 0.2 USDT or 0% on a $1 dedicated wallet.",
    assets: [
      { symbol: "USDT", name: "Tether USD", contractAddress: "0x55d398326f99059fF775485246999027B3197955", decimals: 18, minInvoiceAmount: "0.2" },
      { symbol: "USDC", name: "USD Coin", contractAddress: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18, minInvoiceAmount: "0.2" },
      { symbol: "BNB", name: "BNB", decimals: 18, minInvoiceAmount: "0.0005", isNative: true }
    ]
  },
  {
    id: "opbnb",
    name: "opBNB",
    standard: "opBNB",
    badgeLabel: "opBNB",
    family: "evm",
    nativeSymbol: "BNB",
    pooledSupported: true,
    dedicatedSupported: true,
    requiredConfirmations: 5,
    avgConfirmSeconds: 5,
    accentColor: "#F0B90B",
    seoSlug: "accept-opbnb",
    seoTitle: "Accept opBNB USDT & BNB Payments | Gately",
    seoDescription: "Accept USDT and BNB on opBNB L2 with ~5s finality, ultra-low gas, 0.5% pooled fees from 0.2 USDT, or 0% ongoing fee on a $1 dedicated wallet.",
    assets: [
      { symbol: "USDT", name: "Tether USD", contractAddress: "0x9e5AAC1Ba1a2e6aEd6b32689DFcF62A509Ca96f3", decimals: 18, minInvoiceAmount: "0.2" },
      { symbol: "BNB", name: "BNB", decimals: 18, minInvoiceAmount: "0.0005", isNative: true }
    ]
  },
  {
    id: "base",
    name: "Base",
    standard: "Base",
    badgeLabel: "Base",
    family: "evm",
    nativeSymbol: "ETH",
    pooledSupported: true,
    dedicatedSupported: true,
    requiredConfirmations: 5,
    avgConfirmSeconds: 10,
    accentColor: "#0052FF",
    seoSlug: "accept-usdc-base",
    seoTitle: "Accept USDC & USDT on Base | Gately",
    seoDescription: "Accept native USDC and USDT on Base L2 with 0.5% pooled fees or 0% ongoing fee with a $1 dedicated non-custodial wallet.",
    assets: [
      { symbol: "USDC", name: "USD Coin", contractAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6, minInvoiceAmount: "0.2" },
      { symbol: "USDT", name: "Tether USD", contractAddress: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2", decimals: 6, minInvoiceAmount: "0.2" }
    ]
  },
  {
    id: "polygon",
    name: "Polygon",
    standard: "Polygon",
    badgeLabel: "Polygon",
    family: "evm",
    nativeSymbol: "POL",
    pooledSupported: true,
    dedicatedSupported: true,
    requiredConfirmations: 10,
    avgConfirmSeconds: 20,
    accentColor: "#8247E5",
    seoSlug: "accept-usdt-polygon",
    seoTitle: "Accept USDT & USDC on Polygon | Gately",
    seoDescription: "Accept USDT and USDC on Polygon PoS with ~20s confirmation, 0.5% pooled fees from 0.2 USDT, or 0% ongoing fee on a $1 dedicated wallet.",
    assets: [
      { symbol: "USDT", name: "Tether USD", contractAddress: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6, minInvoiceAmount: "0.2" },
      { symbol: "USDC", name: "USD Coin", contractAddress: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6, minInvoiceAmount: "0.2" }
    ]
  },
  {
    id: "ton",
    name: "TON",
    standard: "TON / Jetton",
    badgeLabel: "TON",
    family: "ton",
    nativeSymbol: "TON",
    pooledSupported: true,
    dedicatedSupported: true,
    requiredConfirmations: 1,
    avgConfirmSeconds: 6,
    accentColor: "#0098EA",
    seoSlug: "accept-ton",
    seoTitle: "Accept TON & USDT Jetton Payments | Gately",
    seoDescription: "Accept Toncoin and USDT Jetton with instant memo-tagged pooled matching or $1 dedicated non-custodial TON wallets.",
    assets: [
      { symbol: "USDT", name: "Tether USD", contractAddress: "EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs", decimals: 6, minInvoiceAmount: "0.2" },
      { symbol: "TON", name: "Toncoin", decimals: 9, minInvoiceAmount: "0.05", isNative: true }
    ]
  },
  {
    id: "tron",
    name: "TRON",
    standard: "TRC20",
    badgeLabel: "TRON / TRC20",
    family: "tron",
    nativeSymbol: "TRX",
    pooledSupported: false,
    dedicatedSupported: true,
    requiredConfirmations: 19,
    avgConfirmSeconds: 60,
    accentColor: "#EF0027",
    seoSlug: "accept-trc20",
    seoTitle: "Accept USDT TRC20 with 0% Platform Fee | Gately",
    seoDescription: "Accept USDT & USDC on TRON (TRC20) with a $1 one-time dedicated non-custodial wallet and 0% ongoing platform fees.",
    assets: [
      { symbol: "USDT", name: "Tether USD", contractAddress: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", decimals: 6, minInvoiceAmount: "1.0" },
      { symbol: "USDC", name: "USD Coin", contractAddress: "TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8", decimals: 6, minInvoiceAmount: "1.0" }
    ]
  },
  {
    id: "ethereum",
    name: "Ethereum",
    standard: "ERC20",
    badgeLabel: "Ethereum / ERC20",
    family: "evm",
    nativeSymbol: "ETH",
    pooledSupported: false,
    dedicatedSupported: true,
    requiredConfirmations: 3,
    avgConfirmSeconds: 36,
    accentColor: "#627EEA",
    seoSlug: "accept-erc20",
    seoTitle: "Accept ETH, USDT & USDC (ERC20) | Gately",
    seoDescription: "Non-custodial Ethereum L1 gateway for ERC20 USDT, USDC, and native ETH with 3-block finality (~36s) and 0% ongoing fees on a $1 wallet.",
    assets: [
      { symbol: "USDT", name: "Tether USD", contractAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6, minInvoiceAmount: "1.0" },
      { symbol: "USDC", name: "USD Coin", contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6, minInvoiceAmount: "1.0" },
      { symbol: "ETH", name: "Ethereum", decimals: 18, minInvoiceAmount: "0.001", isNative: true }
    ]
  },
  {
    id: "litecoin",
    name: "Litecoin",
    standard: "Native SegWit",
    badgeLabel: "Litecoin (ltc1)",
    family: "utxo",
    nativeSymbol: "LTC",
    pooledSupported: false,
    dedicatedSupported: true,
    requiredConfirmations: 3,
    avgConfirmSeconds: 150,
    accentColor: "#345D9D",
    seoSlug: "accept-litecoin",
    seoTitle: "Accept Litecoin (LTC Native SegWit) | Gately",
    seoDescription: "Accept Native SegWit Litecoin (ltc1) payments from 0.01 LTC with UTXO coin selection, ~150s confirmations, and 0% ongoing fee on a $1 wallet.",
    assets: [
      { symbol: "LTC", name: "Litecoin", decimals: 8, minInvoiceAmount: "0.01", isNative: true }
    ]
  }
];

export function getChainById(id: string): ChainConfig | undefined {
  return CHAIN_REGISTRY.find((c) => c.id === id.toLowerCase());
}

export function getChainBySlug(slug: string): ChainConfig | undefined {
  return CHAIN_REGISTRY.find((c) => c.seoSlug === slug);
}
