import type {
  ApiEvidenceEntry,
  GlobalMetrics,
  RwaAsset,
  RwaAssetMetadata,
  RwaHistoricalPoint,
  RwaIssuer,
  RwaUnderlyingToken,
} from "./types";

/**
 * Preview dataset modeled directly after CoinMarketCap Pro API v5
 * `/v5/real-world-assets/assets/list` & `/v5/real-world-assets/issuers/list`.
 * Used ONLY when CMC_API_KEY is not yet configured in .env.local.
 */

interface DemoAssetSeed {
  rwaId: number;
  rank: number;
  name: string;
  symbol: string;
  slug: string;
  assetType: RwaAsset["assetType"];
  price: number;
  marketCap: number;
  volume24h: number;
  percentChange1h: number;
  percentChange24h: number;
  percentChange7d: number;
  description: string;
  website: string;
  primaryExchange?: string;
  industry?: string;
  tokens: RwaUnderlyingToken[];
}

const DEMO_ASSET_SEEDS: DemoAssetSeed[] = [
  {
    rwaId: 1001,
    rank: 1,
    name: "Gold (Tokenized Bullion)",
    symbol: "XAU",
    slug: "gold",
    assetType: "commodity",
    price: 2684.42,
    marketCap: 2980000000,
    volume24h: 214500000,
    percentChange1h: 0.14,
    percentChange24h: 1.48,
    percentChange7d: 3.12,
    description:
      "Tokenized physical gold backed 1:1 by allocated LBMA London Good Delivery gold bars stored in institutional vaults across London and Switzerland.",
    website: "https://coinmarketcap.com/real-world-assets/",
    industry: "Precious Metals",
    tokens: [
      {
        cryptoId: 5176,
        name: "Tether Gold",
        symbol: "XAUt",
        issuerId: "65a1b2c3d4e5f6a7b8c9d001",
        issuerName: "Tether",
      },
      {
        cryptoId: 4705,
        name: "PAX Gold",
        symbol: "PAXG",
        issuerId: "65a1b2c3d4e5f6a7b8c9d002",
        issuerName: "Paxos",
      },
    ],
  },
  {
    rwaId: 1002,
    rank: 2,
    name: "US Short-Term Treasury Fund (BUIDL)",
    symbol: "USTB",
    slug: "us-short-term-treasury-buidl",
    assetType: "government_security",
    price: 1.0,
    marketCap: 2420000000,
    volume24h: 89400000,
    percentChange1h: 0.01,
    percentChange24h: 0.04,
    percentChange7d: 0.09,
    description:
      "Institutional tokenized U.S. Treasury liquidity funds investing in cash, U.S. Treasury bills, and repurchase agreements with daily on-chain yield distribution.",
    website: "https://securitize.io",
    industry: "Sovereign Debt",
    tokens: [
      {
        cryptoId: 31201,
        name: "BlackRock USD Institutional Digital Liquidity Fund",
        symbol: "BUIDL",
        issuerId: "65a1b2c3d4e5f6a7b8c9d003",
        issuerName: "Securitize / BlackRock",
      },
      {
        cryptoId: 31202,
        name: "Franklin OnChain U.S. Government Money Fund",
        symbol: "BENJI",
        issuerId: "65a1b2c3d4e5f6a7b8c9d004",
        issuerName: "Franklin Templeton",
      },
    ],
  },
  {
    rwaId: 1003,
    rank: 3,
    name: "Ondo US Dollar Yield",
    symbol: "USDY",
    slug: "ondo-us-dollar-yield",
    assetType: "government_security",
    price: 1.0842,
    marketCap: 1185000000,
    volume24h: 142300000,
    percentChange1h: 0.02,
    percentChange24h: 0.16,
    percentChange7d: 0.34,
    description:
      "Tokenized note secured by short-term U.S. Treasuries and bank demand deposits, engineered for global on-chain composability and institutional settlement.",
    website: "https://ondo.finance",
    industry: "Sovereign Debt",
    tokens: [
      {
        cryptoId: 29256,
        name: "Ondo US Dollar Yield",
        symbol: "USDY",
        issuerId: "65a1b2c3d4e5f6a7b8c9d005",
        issuerName: "Ondo Finance",
      },
      {
        cryptoId: 28822,
        name: "Ondo Short-Term US Government Treasuries",
        symbol: "OUSG",
        issuerId: "65a1b2c3d4e5f6a7b8c9d005",
        issuerName: "Ondo Finance",
      },
    ],
  },
  {
    rwaId: 1004,
    rank: 4,
    name: "Hashnote US Yield Coin",
    symbol: "USYC",
    slug: "hashnote-us-yield-coin",
    assetType: "government_security",
    price: 1.0691,
    marketCap: 945000000,
    volume24h: 64200000,
    percentChange1h: 0.0,
    percentChange24h: 0.05,
    percentChange7d: 0.14,
    description:
      "On-chain representation of the Hashnote International Short Duration Yield Fund investing in reverse repo and U.S. Treasury bills.",
    website: "https://usyc.hashnote.com",
    industry: "Sovereign Debt",
    tokens: [
      {
        cryptoId: 30451,
        name: "Hashnote USYC",
        symbol: "USYC",
        issuerId: "65a1b2c3d4e5f6a7b8c9d006",
        issuerName: "Circle / Hashnote",
      },
    ],
  },
  {
    rwaId: 1005,
    rank: 5,
    name: "Nvidia Corp",
    symbol: "NVDA",
    slug: "nvidia-corp",
    assetType: "stock",
    price: 141.85,
    marketCap: 682000000,
    volume24h: 168400000,
    percentChange1h: 0.68,
    percentChange24h: 4.82,
    percentChange7d: 9.45,
    description:
      "Tokenized tracking certificates providing on-chain economic exposure to NVIDIA Corporation common stock, collateralized by regulated equity custodians.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Semiconductors",
    tokens: [
      {
        cryptoId: 33101,
        name: "Backed NVIDIA",
        symbol: "bNVDA",
        issuerId: "65a1b2c3d4e5f6a7b8c9d007",
        issuerName: "Backed Finance",
      },
      {
        cryptoId: 33102,
        name: "NVIDIA xStock",
        symbol: "NVDAx",
        issuerId: "65a1b2c3d4e5f6a7b8c9d008",
        issuerName: "xStocks",
      },
    ],
  },
  {
    rwaId: 1006,
    rank: 6,
    name: "S&P 500 Index ETF",
    symbol: "SPY",
    slug: "sp-500-index-etf",
    assetType: "etf",
    price: 604.22,
    marketCap: 548000000,
    volume24h: 92600000,
    percentChange1h: 0.19,
    percentChange24h: 1.24,
    percentChange7d: 2.38,
    description:
      "Tokenized S&P 500 equity index trackers mirroring Core S&P 500 UCITS and SPDR S&P 500 ETF performance on Ethereum and Solana.",
    website: "https://backed.fi",
    primaryExchange: "NYSE Arca",
    industry: "Broad Market Index ETF",
    tokens: [
      {
        cryptoId: 32010,
        name: "Backed CSPX Core S&P 500",
        symbol: "bCSPX",
        issuerId: "65a1b2c3d4e5f6a7b8c9d007",
        issuerName: "Backed Finance",
      },
      {
        cryptoId: 32011,
        name: "SP500 xStock",
        symbol: "SPYx",
        issuerId: "65a1b2c3d4e5f6a7b8c9d008",
        issuerName: "xStocks",
      },
    ],
  },
  {
    rwaId: 1007,
    rank: 7,
    name: "Apple Inc.",
    symbol: "AAPL",
    slug: "apple-inc",
    assetType: "stock",
    price: 238.14,
    marketCap: 412000000,
    volume24h: 74900000,
    percentChange1h: 0.22,
    percentChange24h: 1.92,
    percentChange7d: 4.11,
    description:
      "On-chain tokenized equity wrappers tracking Apple Inc. shares with 24/7 DeFi liquidity pools and regulated custodian backing.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Consumer Technology",
    tokens: [
      {
        cryptoId: 33201,
        name: "Apple xStock",
        symbol: "AAPLx",
        issuerId: "65a1b2c3d4e5f6a7b8c9d008",
        issuerName: "xStocks",
      },
    ],
  },
  {
    rwaId: 1008,
    rank: 8,
    name: "Tesla Inc.",
    symbol: "TSLA",
    slug: "tesla-inc",
    assetType: "stock",
    price: 356.9,
    marketCap: 368000000,
    volume24h: 118200000,
    percentChange1h: 0.94,
    percentChange24h: 6.14,
    percentChange7d: 11.82,
    description:
      "Tokenized representations of Tesla Inc. common shares enabling global 24/7 secondary trading and DeFi collateralization.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Automotive & Energy",
    tokens: [
      {
        cryptoId: 33202,
        name: "Tesla xStock",
        symbol: "TSLAx",
        issuerId: "65a1b2c3d4e5f6a7b8c9d008",
        issuerName: "xStocks",
      },
    ],
  },
  {
    rwaId: 1009,
    rank: 9,
    name: "Silver (Tokenized Bullion)",
    symbol: "XAG",
    slug: "silver",
    assetType: "commodity",
    price: 31.48,
    marketCap: 294000000,
    volume24h: 41800000,
    percentChange1h: -0.18,
    percentChange24h: 2.35,
    percentChange7d: 5.04,
    description:
      "1:1 physically allocated fine silver bullion tokenized on-chain for fractional ownership, instant settlement, and audit transparency.",
    website: "https://kinesis.money",
    industry: "Precious Metals",
    tokens: [
      {
        cryptoId: 21044,
        name: "Kinesis Silver",
        symbol: "KAG",
        issuerId: "65a1b2c3d4e5f6a7b8c9d009",
        issuerName: "Kinesis",
      },
    ],
  },
  {
    rwaId: 1010,
    rank: 10,
    name: "Euro Sovereign Reserve",
    symbol: "EURC",
    slug: "euro-sovereign-reserve",
    assetType: "currency",
    price: 1.058,
    marketCap: 265000000,
    volume24h: 53400000,
    percentChange1h: -0.04,
    percentChange24h: -0.28,
    percentChange7d: -0.62,
    description:
      "MiCA-compliant Euro-denominated tokenized cash and sovereign reserve instruments backed by regulated European financial institutions.",
    website: "https://circle.com",
    industry: "Fiat Reserve",
    tokens: [
      {
        cryptoId: 20641,
        name: "EURC",
        symbol: "EURC",
        issuerId: "65a1b2c3d4e5f6a7b8c9d006",
        issuerName: "Circle / Hashnote",
      },
    ],
  },
  {
    rwaId: 1011,
    rank: 11,
    name: "Nasdaq-100 Tech ETF",
    symbol: "QQQ",
    slug: "nasdaq-100-etf",
    assetType: "etf",
    price: 518.65,
    marketCap: 228000000,
    volume24h: 47200000,
    percentChange1h: 0.35,
    percentChange24h: 2.08,
    percentChange7d: 4.91,
    description:
      "Tokenized Nasdaq-100 ETF exposure offering programmable on-chain access to the largest non-financial companies listed on Nasdaq.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Technology Index ETF",
    tokens: [
      {
        cryptoId: 33210,
        name: "QQQ xStock",
        symbol: "QQQx",
        issuerId: "65a1b2c3d4e5f6a7b8c9d008",
        issuerName: "xStocks",
      },
    ],
  },
  {
    rwaId: 1012,
    rank: 12,
    name: "US Treasury 1-3Y Bond ETF",
    symbol: "SHY",
    slug: "us-treasury-1-3y-bond-etf",
    assetType: "etf",
    price: 82.14,
    marketCap: 196000000,
    volume24h: 19400000,
    percentChange1h: 0.01,
    percentChange24h: 0.11,
    percentChange7d: 0.25,
    description:
      "Tokenized short-duration U.S. Treasury bond ETF tracking 1–3 year U.S. Treasury securities with transparent reserve attestations.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Fixed Income ETF",
    tokens: [
      {
        cryptoId: 32012,
        name: "Backed IB01 $ Treasury Bond 0-1yr",
        symbol: "bIB01",
        issuerId: "65a1b2c3d4e5f6a7b8c9d007",
        issuerName: "Backed Finance",
      },
    ],
  },
  {
    rwaId: 1013,
    rank: 13,
    name: "Coinbase Global Inc.",
    symbol: "COIN",
    slug: "coinbase-global",
    assetType: "stock",
    price: 312.45,
    marketCap: 174000000,
    volume24h: 48600000,
    percentChange1h: 0.51,
    percentChange24h: 3.76,
    percentChange7d: 8.21,
    description:
      "Tokenized common stock wrappers tracking Coinbase Global Inc. (NASDAQ: COIN) across EVM and Solana venues.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Financial Infrastructure",
    tokens: [
      {
        cryptoId: 32015,
        name: "Backed Coinbase Global",
        symbol: "bCOIN",
        issuerId: "65a1b2c3d4e5f6a7b8c9d007",
        issuerName: "Backed Finance",
      },
    ],
  },
  {
    rwaId: 1014,
    rank: 14,
    name: "US Residential Real Estate Pool",
    symbol: "REALT",
    slug: "us-residential-real-estate",
    assetType: "real_estate",
    price: 54.82,
    marketCap: 142000000,
    volume24h: 6400000,
    percentChange1h: 0.0,
    percentChange24h: -0.45,
    percentChange7d: 0.82,
    description:
      "Fractionalized ownership tokens representing income-producing U.S. residential rental properties distributing weekly rental yield on-chain.",
    website: "https://realt.co",
    industry: "Residential Real Estate",
    tokens: [
      {
        cryptoId: 34001,
        name: "RealT Property Portfolio",
        symbol: "REALT",
        issuerId: "65a1b2c3d4e5f6a7b8c9d010",
        issuerName: "RealT",
      },
    ],
  },
  {
    rwaId: 1015,
    rank: 15,
    name: "Microsoft Corp",
    symbol: "MSFT",
    slug: "microsoft-corp",
    assetType: "stock",
    price: 442.18,
    marketCap: 136000000,
    volume24h: 22100000,
    percentChange1h: -0.09,
    percentChange24h: -0.74,
    percentChange7d: 1.56,
    description:
      "Tokenized tracking equity representing Microsoft Corporation shares backed by regulated institutional custody.",
    website: "https://backed.fi",
    primaryExchange: "NASDAQ",
    industry: "Enterprise Software",
    tokens: [
      {
        cryptoId: 33220,
        name: "Microsoft xStock",
        symbol: "MSFTx",
        issuerId: "65a1b2c3d4e5f6a7b8c9d008",
        issuerName: "xStocks",
      },
    ],
  },
  {
    rwaId: 1016,
    rank: 16,
    name: "Apollo Diversified Credit Fund",
    symbol: "ACRED",
    slug: "apollo-diversified-credit",
    assetType: "etf",
    price: 1024.5,
    marketCap: 118000000,
    volume24h: 8900000,
    percentChange1h: 0.03,
    percentChange24h: 0.32,
    percentChange7d: 0.94,
    description:
      "Tokenized feeder fund providing qualified on-chain access to Apollo's diversified corporate and asset-backed private credit strategy.",
    website: "https://securitize.io",
    industry: "Private Credit",
    tokens: [
      {
        cryptoId: 34105,
        name: "Securitize ACRED",
        symbol: "ACRED",
        issuerId: "65a1b2c3d4e5f6a7b8c9d003",
        issuerName: "Securitize / BlackRock",
      },
    ],
  },
];

export const DEMO_ISSUERS: RwaIssuer[] = [
  { issuerId: "65a1b2c3d4e5f6a7b8c9d007", name: "Backed Finance", numTokens: 58 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d008", name: "xStocks", numTokens: 54 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d003", name: "Securitize / BlackRock", numTokens: 19 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d005", name: "Ondo Finance", numTokens: 14 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d004", name: "Franklin Templeton", numTokens: 11 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d002", name: "Paxos", numTokens: 8 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d001", name: "Tether", numTokens: 6 },
  { issuerId: "65a1b2c3d4e5f6a7b8c9d006", name: "Circle / Hashnote", numTokens: 5 },
];

export function getDemoAssets(assetType?: string | null): RwaAsset[] {
  const now = new Date().toISOString();
  const filtered =
    assetType && assetType !== "all"
      ? DEMO_ASSET_SEEDS.filter((item) => item.assetType === assetType)
      : DEMO_ASSET_SEEDS;

  return filtered.map((seed) => ({
    id: String(seed.rwaId),
    rwaId: seed.rwaId,
    rank: seed.rank,
    name: seed.name,
    symbol: seed.symbol,
    slug: seed.slug,
    assetType: seed.assetType,
    price: seed.price,
    marketCap: seed.marketCap,
    volume24h: seed.volume24h,
    percentChange1h: seed.percentChange1h,
    percentChange24h: seed.percentChange24h,
    percentChange7d: seed.percentChange7d,
    liquidityRatio:
      seed.marketCap > 0 ? (seed.volume24h / seed.marketCap) * 100 : 0,
    hasTokens: seed.tokens.length > 0,
    tokenCount: seed.tokens.length,
    tokens: seed.tokens,
    lastUpdated: now,
    source: "demo-preview",
  }));
}

export function getDemoGlobalMetrics(): GlobalMetrics {
  return {
    totalMarketCapUsd: 3_420_000_000_000,
    totalVolume24hUsd: 148_500_000_000,
    btcDominance: 56.42,
    ethDominance: 13.18,
    activeCryptocurrencies: 10482,
    marketCapChange24h: 1.84,
    lastUpdated: new Date().toISOString(),
    source: "demo-preview",
  };
}

export function getDemoAssetDetail(idOrSlug: string): {
  asset: RwaAsset | null;
  metadata: RwaAssetMetadata | null;
  tokens: RwaUnderlyingToken[];
  history: RwaHistoricalPoint[];
} {
  const seed =
    DEMO_ASSET_SEEDS.find(
      (s) =>
        String(s.rwaId) === idOrSlug ||
        s.slug === idOrSlug ||
        s.symbol.toLowerCase() === idOrSlug.toLowerCase()
    ) ?? DEMO_ASSET_SEEDS[0];

  const now = new Date();
  const assets = getDemoAssets();
  const asset = assets.find((a) => a.rwaId === seed.rwaId) ?? null;

  const metadata: RwaAssetMetadata = {
    rwaId: seed.rwaId,
    name: seed.name,
    symbol: seed.symbol,
    slug: seed.slug,
    assetType: seed.assetType,
    description: seed.description,
    logo: null,
    website: seed.website,
    primaryExchange: seed.primaryExchange ?? null,
    industry: seed.industry ?? null,
    country: "United States",
  };

  // Generate deterministic 14-day trend ending at current price/marketCap
  const history: RwaHistoricalPoint[] = [];
  const volatility =
    seed.assetType === "government_security" || seed.assetType === "currency"
      ? 0.002
      : seed.assetType === "commodity"
        ? 0.014
        : 0.028;

  for (let i = 13; i >= 0; i--) {
    const dt = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const wave =
      i === 0
        ? 0
        : Math.sin((seed.rwaId + i) * 0.9) * volatility -
          (i / 14) * ((seed.percentChange7d || 1) / 100);
    const factor = Math.max(0.7, 1 + wave);
    const volWave = 0.8 + ((Math.cos(seed.rwaId + i * 1.3) + 1) / 2) * 0.45;
    history.push({
      timestamp: dt.toISOString(),
      label: dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      price: Number((seed.price * factor).toFixed(seed.price >= 10 ? 2 : 4)),
      marketCap: Math.round(seed.marketCap * (0.95 + (1 - i / 14) * 0.05)),
      volume24h: Math.round(seed.volume24h * volWave),
    });
  }

  return { asset, metadata, tokens: seed.tokens, history };
}

export function buildDemoEvidence(
  assets: RwaAsset[],
  issuers: RwaIssuer[],
  globalMetrics: GlobalMetrics
): ApiEvidenceEntry[] {
  const now = new Date().toISOString();
  return [
    {
      id: "demo-rwa-list",
      label: "RWA Assets List (Preview Mode)",
      method: "GET",
      endpointUrl:
        "https://pro-api.coinmarketcap.com/v5/real-world-assets/assets/list?start=1&limit=50&convert=USD",
      endpointPath: "/v5/real-world-assets/assets/list",
      statusCode: 200,
      statusText: "PREVIEW (Configure CMC_API_KEY)",
      timestamp: now,
      latencyMs: 14,
      cmcElapsedMs: null,
      creditCount: 0,
      cached: false,
      cacheTtlRemainingSec: null,
      mode: "demo",
      note: "CMC_API_KEY is not configured yet. Add your key in .env.local (or Vercel Environment Variables) and click Refresh to fetch live CoinMarketCap Pro API responses.",
      headersRedacted: {
        Accept: "application/json",
        "X-CMC_PRO_API_KEY": "(not configured — set CMC_API_KEY in .env.local)",
      },
      responsePreview: {
        status: {
          timestamp: now,
          error_code: 0,
          error_message: null,
          elapsed: 12,
          credit_count: 1,
          notice: "PREVIEW SAMPLE — mirrors CMC /v5/real-world-assets/assets/list schema",
        },
        data: {
          rwa_assets: assets.slice(0, 3).map((a) => ({
            rwa_id: a.rwaId,
            name: a.name,
            symbol: a.symbol,
            slug: a.slug,
            asset_type: a.assetType,
            rwa_rank: a.rank,
            has_tokens: a.hasTokens,
            quote: {
              USD: {
                price: a.price,
                market_cap: a.marketCap,
                volume_24h: a.volume24h,
                percent_change_24h: a.percentChange24h,
                percent_change_7d: a.percentChange7d,
                last_updated: a.lastUpdated,
              },
            },
          })),
          total_size: assets.length,
          has_more: false,
        },
      },
    },
    {
      id: "demo-rwa-issuers",
      label: "RWA Issuers Directory (Preview Mode)",
      method: "GET",
      endpointUrl:
        "https://pro-api.coinmarketcap.com/v5/real-world-assets/issuers/list?start=1&limit=25",
      endpointPath: "/v5/real-world-assets/issuers/list",
      statusCode: 200,
      statusText: "PREVIEW (Configure CMC_API_KEY)",
      timestamp: now,
      latencyMs: 9,
      cmcElapsedMs: null,
      creditCount: 0,
      cached: false,
      cacheTtlRemainingSec: null,
      mode: "demo",
      note: "Will query CoinMarketCap /v5/real-world-assets/issuers/list once CMC_API_KEY is active.",
      headersRedacted: {
        Accept: "application/json",
        "X-CMC_PRO_API_KEY": "(not configured — set CMC_API_KEY in .env.local)",
      },
      responsePreview: {
        status: { timestamp: now, error_code: 0, credit_count: 1 },
        data: issuers.slice(0, 5).map((iss) => ({
          issuer_id: iss.issuerId,
          name: iss.name,
          num_tokens: iss.numTokens,
        })),
      },
    },
    {
      id: "demo-global-metrics",
      label: "Global Crypto Metrics (Preview Mode)",
      method: "GET",
      endpointUrl:
        "https://pro-api.coinmarketcap.com/v1/global-metrics/quotes/latest?convert=USD",
      endpointPath: "/v1/global-metrics/quotes/latest",
      statusCode: 200,
      statusText: "PREVIEW (Configure CMC_API_KEY)",
      timestamp: now,
      latencyMs: 8,
      cmcElapsedMs: null,
      creditCount: 0,
      cached: false,
      cacheTtlRemainingSec: null,
      mode: "demo",
      note: "Used to benchmark Total RWA Market Cap against Total Global Crypto Market Cap.",
      headersRedacted: {
        Accept: "application/json",
        "X-CMC_PRO_API_KEY": "(not configured — set CMC_API_KEY in .env.local)",
      },
      responsePreview: {
        status: { timestamp: now, error_code: 0, credit_count: 1 },
        data: {
          active_cryptocurrencies: globalMetrics.activeCryptocurrencies,
          btc_dominance: globalMetrics.btcDominance,
          eth_dominance: globalMetrics.ethDominance,
          quote: {
            USD: {
              total_market_cap: globalMetrics.totalMarketCapUsd,
              total_volume_24h: globalMetrics.totalVolume24hUsd,
              total_market_cap_yesterday_percentage_change:
                globalMetrics.marketCapChange24h,
              last_updated: globalMetrics.lastUpdated,
            },
          },
        },
      },
    },
  ];
}
