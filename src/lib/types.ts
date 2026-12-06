export type RwaAssetType =
  | "government_security"
  | "commodity"
  | "stock"
  | "etf"
  | "currency"
  | "real_estate"
  | "other";

export interface RwaUnderlyingToken {
  cryptoId?: number;
  name: string;
  symbol: string;
  price?: number | null;
  marketCap?: number | null;
  volume24h?: number | null;
  issuerId?: string | null;
  issuerName?: string | null;
}

export interface RwaAsset {
  id: string;
  rwaId: number;
  rank: number;
  name: string;
  symbol: string;
  slug: string;
  assetType: RwaAssetType;
  price: number;
  marketCap: number;
  volume24h: number;
  percentChange1h: number | null;
  percentChange24h: number;
  percentChange7d: number | null;
  liquidityRatio: number; // volume24h / marketCap (%)
  hasTokens: boolean;
  tokenCount?: number;
  tokens?: RwaUnderlyingToken[];
  lastUpdated: string;
  source: "cmc-v5-rwa" | "cmc-v1-category" | "cmc-v1-listings" | "demo-preview";
}

export interface RwaIssuer {
  issuerId: string;
  name: string;
  numTokens: number;
  website?: string | null;
}

export interface GlobalMetrics {
  totalMarketCapUsd: number;
  totalVolume24hUsd: number;
  btcDominance: number;
  ethDominance: number;
  activeCryptocurrencies: number;
  marketCapChange24h: number | null;
  lastUpdated: string;
  source: "cmc-v1-global" | "demo-preview";
}

export interface RwaKpiSummary {
  totalMarketCap: number;
  totalVolume24h: number;
  avgLiquidityRatio: number;
  rwaShareOfGlobalCrypto: number | null;
  trackedAssetCount: number;
  totalUniverseCount: number;
  topGainer: RwaAsset | null;
  highestLiquidity: RwaAsset | null;
}

export interface ApiEvidenceEntry {
  id: string;
  label: string;
  method: "GET";
  endpointUrl: string;
  endpointPath: string;
  statusCode: number;
  statusText: string;
  timestamp: string;
  latencyMs: number;
  cmcElapsedMs: number | null;
  creditCount: number | null;
  cached: boolean;
  cacheTtlRemainingSec: number | null;
  mode: "live" | "fallback" | "demo" | "error";
  note?: string;
  headersRedacted: Record<string, string>;
  responsePreview: unknown;
}

export interface RwaDashboardPayload {
  mode: "live" | "fallback" | "demo";
  modeMessage: string;
  fetchedAt: string;
  cacheTtlSeconds: number;
  cached: boolean;
  cacheAgeSeconds: number;
  activeEndpoint: string;
  assets: RwaAsset[];
  issuers: RwaIssuer[];
  globalMetrics: GlobalMetrics | null;
  kpis: RwaKpiSummary;
  evidence: ApiEvidenceEntry[];
}

export interface RwaHistoricalPoint {
  timestamp: string;
  label: string;
  price: number;
  marketCap: number;
  volume24h: number;
}

export interface RwaAssetMetadata {
  rwaId: number;
  name: string;
  symbol: string;
  slug: string;
  assetType: RwaAssetType;
  description: string | null;
  logo: string | null;
  website: string | null;
  primaryExchange?: string | null;
  industry?: string | null;
  country?: string | null;
  founded?: string | null;
  employees?: number | null;
  cik?: string | null;
}

export interface RwaAssetDetailPayload {
  mode: "live" | "fallback" | "demo";
  fetchedAt: string;
  cached: boolean;
  asset: RwaAsset | null;
  metadata: RwaAssetMetadata | null;
  tokens: RwaUnderlyingToken[];
  history: RwaHistoricalPoint[];
  evidence: ApiEvidenceEntry[];
}
