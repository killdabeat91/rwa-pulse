import { serverCache } from "./cache";
import {
  buildDemoEvidence,
  DEMO_ISSUERS,
  getDemoAssetDetail,
  getDemoAssets,
  getDemoGlobalMetrics,
} from "./demo-data";
import type {
  ApiEvidenceEntry,
  GlobalMetrics,
  RwaAsset,
  RwaAssetDetailPayload,
  RwaAssetMetadata,
  RwaAssetType,
  RwaDashboardPayload,
  RwaHistoricalPoint,
  RwaIssuer,
  RwaKpiSummary,
  RwaUnderlyingToken,
} from "./types";

/**
 * Easily configurable CoinMarketCap Pro API endpoints.
 * Override CMC_RWA_ENDPOINT or CMC_API_BASE_URL in .env.local if needed.
 */
export const CMC_CONFIG = {
  baseUrl: (
    process.env.CMC_API_BASE_URL || "https://pro-api.coinmarketcap.com"
  ).replace(/\/+$/, ""),
  cacheTtlSeconds: Math.max(
    10,
    Number.parseInt(process.env.CMC_CACHE_TTL_SECONDS || "60", 10) || 60
  ),
  endpoints: {
    rwaList:
      process.env.CMC_RWA_ENDPOINT || "/v5/real-world-assets/assets/list",
    rwaMap: "/v5/real-world-assets/map",
    rwaInfo: "/v5/real-world-assets/info",
    rwaQuotesLatest: "/v5/real-world-assets/quotes/latest",
    rwaQuotesHistorical: "/v5/real-world-assets/quotes/historical",
    rwaIssuersList: "/v5/real-world-assets/issuers/list",
    globalMetrics: "/v1/global-metrics/quotes/latest",
    fallbackCategory: "/v1/cryptocurrency/category",
    fallbackListings: "/v1/cryptocurrency/listings/latest",
  },
  rwaCategoryId: process.env.CMC_RWA_CATEGORY_ID || "6400b58c1701313dc2e853a9",
} as const;

const PLACEHOLDER_KEYS = new Set([
  "",
  "your_api_key_here",
  "dan_key_cua_ban_vao_day",
  "changeme",
  "replace_me",
  "test",
]);

const KNOWN_RWA_SYMBOLS = new Set([
  "ONDO",
  "PAXG",
  "XAUT",
  "OM",
  "USYC",
  "USDY",
  "OUSG",
  "BUIDL",
  "BENJI",
  "CFG",
  "SYRUP",
  "MPL",
  "PENDLE",
  "RSR",
  "TRU",
  "POLYX",
  "XDC",
  "PRO",
  "GFI",
  "CPOOL",
  "RIO",
  "NXRA",
  "PLUME",
  "USUAL",
  "MKR",
  "SKY",
  "KAG",
  "KAU",
  "EURC",
  "TBILL",
  "ACRED",
]);

const RWA_TAG_KEYWORDS = [
  "real-world-assets",
  "rwa",
  "tokenized-assets",
  "tokenized-gold",
  "tokenized-stock",
  "tokenized-treasuries",
  "tokenized-etf",
  "tokenized-real-estate",
  "asset-backed",
];

function getConfiguredApiKey(): string | null {
  const raw = process.env.CMC_API_KEY?.trim() || "";
  if (!raw || PLACEHOLDER_KEYS.has(raw.toLowerCase())) {
    return null;
  }
  return raw;
}

function redactApiKey(apiKey: string): string {
  if (apiKey.length <= 6) return "•••••••• (redacted)";
  return `••••••••••••${apiKey.slice(-4)} (redacted · server-side only)`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function normalizeAssetType(
  rawType: unknown,
  tags?: string[],
  symbol?: string
): RwaAssetType {
  const normalized = (typeof rawType === "string" ? rawType : "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (
    normalized === "government_security" ||
    normalized === "treasury" ||
    normalized === "bond" ||
    normalized === "sovereign_debt"
  ) {
    return "government_security";
  }
  if (normalized === "commodity" || normalized === "commodities") {
    return "commodity";
  }
  if (
    normalized === "stock" ||
    normalized === "equity" ||
    normalized === "equities"
  ) {
    return "stock";
  }
  if (normalized === "etf" || normalized === "fund" || normalized === "index") {
    return "etf";
  }
  if (normalized === "currency" || normalized === "fiat" || normalized === "fx") {
    return "currency";
  }
  if (normalized === "real_estate" || normalized === "property") {
    return "real_estate";
  }

  const lowerTags = (tags || []).map((t) => t.toLowerCase());
  const upperSym = (symbol || "").toUpperCase();
  if (
    lowerTags.some((t) => t.includes("gold") || t.includes("commodit")) ||
    ["PAXG", "XAUT", "KAU", "KAG", "XAU", "XAG", "GOLD", "SILVER"].includes(
      upperSym
    )
  ) {
    return "commodity";
  }
  if (
    lowerTags.some((t) => t.includes("treasur") || t.includes("bond")) ||
    [
      "USDY",
      "OUSG",
      "USYC",
      "BUIDL",
      "BENJI",
      "TBILL",
      "ONDO",
      "USUAL",
    ].includes(upperSym)
  ) {
    return "government_security";
  }
  if (lowerTags.some((t) => t.includes("stock") || t.includes("equit"))) {
    return "stock";
  }
  if (lowerTags.some((t) => t.includes("etf") || t.includes("fund"))) {
    return "etf";
  }
  if (lowerTags.some((t) => t.includes("real-estate"))) {
    return "real_estate";
  }
  if (["EURC", "EURT", "GYEN"].includes(upperSym)) {
    return "currency";
  }

  return "other";
}

function buildCompactPreview(payload: unknown): unknown {
  const root = asRecord(payload);
  if (!root) return payload;

  const cloned: Record<string, unknown> = {};
  if ("status" in root) cloned.status = root.status;

  if ("data" in root) {
    const data = root.data;
    if (Array.isArray(data)) {
      cloned.data = data.slice(0, 5);
      if (data.length > 5) {
        cloned._preview_note = `Showing first 5 of ${data.length} items from live CMC API response.`;
      }
    } else {
      const dataObj = asRecord(data);
      if (dataObj) {
        const previewData: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(dataObj)) {
          if (Array.isArray(v)) {
            previewData[k] = v.slice(0, 5);
            if (v.length > 5) {
              previewData[`_${k}_total_returned`] = v.length;
            }
          } else {
            previewData[k] = v;
          }
        }
        cloned.data = previewData;
      } else {
        cloned.data = data;
      }
    }
  }
  return cloned;
}

interface CmcCallResult {
  ok: boolean;
  statusCode: number;
  statusText: string;
  body: Record<string, unknown> | null;
  evidence: ApiEvidenceEntry;
}

async function callCmcApi(
  path: string,
  params: Record<string, string | number | undefined>,
  label: string,
  apiKey: string,
  modeHint: "live" | "fallback" = "live"
): Promise<CmcCallResult> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const queryString = search.toString();
  const endpointUrl = `${CMC_CONFIG.baseUrl}${path}${queryString ? `?${queryString}` : ""}`;
  const startedAt = performance.now();
  const timestamp = new Date().toISOString();

  try {
    const response = await fetch(endpointUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-CMC_PRO_API_KEY": apiKey,
      },
      cache: "no-store",
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    let parsed: Record<string, unknown> | null = null;
    try {
      const json = await response.json();
      parsed = asRecord(json);
    } catch {
      parsed = null;
    }

    const statusObj = asRecord(parsed?.status);
    const cmcErrorCode = asNumber(statusObj?.error_code);
    const cmcErrorMsg = asString(statusObj?.error_message);
    const cmcElapsedMs = asNumber(statusObj?.elapsed);
    const creditCount = asNumber(statusObj?.credit_count);

    const isSuccess =
      response.ok && (cmcErrorCode === null || cmcErrorCode === 0);

    const evidence: ApiEvidenceEntry = {
      id: `${path}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label,
      method: "GET",
      endpointUrl,
      endpointPath: path,
      statusCode: response.status,
      statusText: response.statusText || (isSuccess ? "OK" : "ERROR"),
      timestamp,
      latencyMs,
      cmcElapsedMs,
      creditCount,
      cached: false,
      cacheTtlRemainingSec: CMC_CONFIG.cacheTtlSeconds,
      mode: isSuccess ? modeHint : "error",
      note: !isSuccess
        ? cmcErrorMsg || `Upstream CMC API returned HTTP ${response.status}`
        : undefined,
      headersRedacted: {
        Accept: "application/json",
        "X-CMC_PRO_API_KEY": redactApiKey(apiKey),
      },
      responsePreview: parsed
        ? buildCompactPreview(parsed)
        : { error: `Empty or non-JSON body (HTTP ${response.status})` },
    };

    return {
      ok: isSuccess,
      statusCode: response.status,
      statusText: evidence.statusText,
      body: parsed,
      evidence,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const message =
      err instanceof Error ? err.message : "Network request failed";
    const evidence: ApiEvidenceEntry = {
      id: `${path}-${Date.now()}`,
      label,
      method: "GET",
      endpointUrl,
      endpointPath: path,
      statusCode: 502,
      statusText: "NETWORK ERROR",
      timestamp,
      latencyMs,
      cmcElapsedMs: null,
      creditCount: null,
      cached: false,
      cacheTtlRemainingSec: null,
      mode: "error",
      note: message,
      headersRedacted: {
        Accept: "application/json",
        "X-CMC_PRO_API_KEY": redactApiKey(apiKey),
      },
      responsePreview: { error: message },
    };

    return {
      ok: false,
      statusCode: 502,
      statusText: "NETWORK ERROR",
      body: null,
      evidence,
    };
  }
}

function parseTokensArray(rawTokens: unknown): RwaUnderlyingToken[] {
  if (!Array.isArray(rawTokens)) return [];
  const tokens: RwaUnderlyingToken[] = [];
  for (const item of rawTokens) {
    const rec = asRecord(item);
    if (!rec) continue;
    const symbol = asString(rec.symbol) || asString(rec.token_symbol);
    const name = asString(rec.name) || asString(rec.token_name) || symbol;
    if (!symbol && !name) continue;
    tokens.push({
      cryptoId: asNumber(rec.crypto_id) ?? asNumber(rec.id) ?? undefined,
      symbol: symbol || "TOKEN",
      name: name || symbol || "Token",
      price: asNumber(rec.price),
      marketCap: asNumber(rec.market_cap),
      volume24h: asNumber(rec.volume_24h),
      issuerId: asString(rec.issuer_id),
      issuerName: asString(rec.issuer_name),
    });
  }
  return tokens.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
}

function extractFirstV5RwaItem(
  body: Record<string, unknown>,
  rwaId?: number
): Record<string, unknown> | null {
  const data = body.data;
  if (Array.isArray(data)) {
    return asRecord(data[0]);
  }
  const dataObj = asRecord(data);
  if (!dataObj) return null;

  if (Array.isArray(dataObj.rwa_assets)) {
    return asRecord(dataObj.rwa_assets[0]);
  }
  if (rwaId !== undefined) {
    const byId = asRecord(dataObj[String(rwaId)]);
    if (byId) return byId;
  }
  const firstVal = Object.values(dataObj).find((v) => asRecord(v) !== null);
  return asRecord(firstVal) ?? dataObj;
}

/**
 * Parser matching live CMC `/v5/real-world-assets/assets/list`
 */
function parseV5RwaList(body: Record<string, unknown>): {
  assets: RwaAsset[];
  totalUniverseCount: number;
} {
  const data = body.data;
  const dataObj = asRecord(data);
  const statusObj = asRecord(body.status);

  let rawItems: unknown[] = [];
  if (Array.isArray(data)) {
    rawItems = data;
  } else if (dataObj) {
    if (Array.isArray(dataObj.rwa_assets)) rawItems = dataObj.rwa_assets;
    else if (Array.isArray(dataObj.assets)) rawItems = dataObj.assets;
    else if (Array.isArray(dataObj.items)) rawItems = dataObj.items;
    else if (Array.isArray(dataObj.list)) rawItems = dataObj.list;
  }

  const totalUniverseCount =
    asNumber(dataObj?.total_size) ??
    asNumber(dataObj?.total_count) ??
    asNumber(statusObj?.total_count) ??
    rawItems.length;

  const now = new Date().toISOString();
  const parsed: RwaAsset[] = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = asRecord(rawItems[i]);
    if (!item) continue;

    const rwaId = asNumber(item.rwa_id) ?? asNumber(item.id) ?? i + 1;
    const name = asString(item.name) || `RWA #${rwaId}`;
    const symbol = asString(item.symbol) || `RWA${rwaId}`;
    const slug =
      asString(item.slug) ||
      asString(item.rwa_slug) ||
      symbol.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    // Live v5 returns both top-level average_tokenized_price / tokenized_market_cap AND quotes: [{ symbol: "USD", ... }]
    const quotesArr = Array.isArray(item.quotes) ? item.quotes : null;
    const usdFromArray = quotesArr
      ? asRecord(
          quotesArr.find((q) => asRecord(q)?.symbol === "USD") ?? quotesArr[0]
        )
      : null;
    const quoteMap = asRecord(item.quote) ?? asRecord(item.tokenized_quote);
    const usdQuote =
      usdFromArray ??
      asRecord(quoteMap?.USD) ??
      asRecord(quoteMap?.usd) ??
      item;

    const price =
      asNumber(item.average_tokenized_price) ??
      asNumber(usdQuote?.average_tokenized_price) ??
      asNumber(usdQuote?.price) ??
      asNumber(item.price) ??
      0;

    const marketCap =
      asNumber(item.tokenized_market_cap) ??
      asNumber(usdQuote?.tokenized_market_cap) ??
      asNumber(usdQuote?.market_cap) ??
      asNumber(item.market_cap) ??
      0;

    const volume24h =
      asNumber(item.tokenized_volume_24h) ??
      asNumber(usdQuote?.tokenized_volume_24h) ??
      asNumber(usdQuote?.volume_24h) ??
      asNumber(item.volume_24h) ??
      0;

    const percentChange1h =
      asNumber(usdQuote?.percent_change_1h) ??
      asNumber(item.percent_change_1h) ??
      null;

    const percentChange24h =
      asNumber(usdQuote?.percent_change_24h) ??
      asNumber(usdQuote?.price_change_24h) ??
      asNumber(item.percent_change_24h) ??
      0;

    const percentChange7d =
      asNumber(usdQuote?.percent_change_7d) ??
      asNumber(item.percent_change_7d) ??
      null;

    const rank = asNumber(item.rwa_rank) ?? asNumber(item.rank) ?? i + 1;
    const tokens = parseTokensArray(item.tokens);
    const hasTokens =
      typeof item.has_tokens === "boolean"
        ? item.has_tokens
        : tokens.length > 0 || marketCap > 0;
    const liquidityRatio = marketCap > 0 ? (volume24h / marketCap) * 100 : 0;

    parsed.push({
      id: String(rwaId),
      rwaId,
      rank,
      name,
      symbol,
      slug,
      assetType: normalizeAssetType(item.asset_type, undefined, symbol),
      price,
      marketCap,
      volume24h,
      percentChange1h,
      percentChange24h,
      percentChange7d,
      liquidityRatio,
      hasTokens,
      tokenCount: asNumber(item.num_tokens) ?? (tokens.length || undefined),
      tokens: tokens.length > 0 ? tokens : undefined,
      lastUpdated:
        asString(item.last_updated) ?? asString(usdQuote?.last_updated) ?? now,
      source: "cmc-v5-rwa",
    });
  }

  // Keep assets with live tokenized market activity so KPIs & charts stay meaningful
  const withMarketData = parsed.filter(
    (a) => a.marketCap > 0 || a.volume24h > 0
  );
  const finalAssets = withMarketData.length > 0 ? withMarketData : parsed;

  finalAssets.sort((a, b) => {
    if (b.marketCap !== a.marketCap) return b.marketCap - a.marketCap;
    return a.rank - b.rank;
  });

  // Assign clean rank by tokenized market cap within active universe
  const rankedAssets = finalAssets.map((asset, idx) => ({
    ...asset,
    rank: idx + 1,
  }));

  return { assets: rankedAssets, totalUniverseCount };
}

/**
 * Enrich live v5 RWA assets with real 24h & 7d percentage changes computed
 * from a single batched `/v5/real-world-assets/quotes/historical` call.
 */
function applyHistoricalDeltas(
  assets: RwaAsset[],
  histBody: Record<string, unknown>
): RwaAsset[] {
  const dataObj = asRecord(histBody.data);
  const rwaAssets = Array.isArray(dataObj?.rwa_assets)
    ? dataObj.rwa_assets
    : [];

  const deltaMap = new Map<
    number,
    { change24h: number; change7d: number | null }
  >();

  for (const raw of rwaAssets) {
    const rec = asRecord(raw);
    if (!rec) continue;
    const rwaId = asNumber(rec.rwa_id);
    const quotes = Array.isArray(rec.quotes) ? rec.quotes : [];
    if (rwaId === null || quotes.length < 2) continue;

    const prices = quotes
      .map((q) => {
        const qr = asRecord(q);
        return asNumber(qr?.average_tokenized_price) ?? asNumber(qr?.price);
      })
      .filter((p): p is number => p !== null && p > 0);

    if (prices.length < 2) continue;

    const latestPrice = prices[prices.length - 1];
    const prevDayPrice = prices[prices.length - 2];
    const firstPrice = prices[0];

    const change24h =
      prevDayPrice > 0
        ? ((latestPrice - prevDayPrice) / prevDayPrice) * 100
        : 0;
    const change7d =
      prices.length >= 6 && firstPrice > 0
        ? ((latestPrice - firstPrice) / firstPrice) * 100
        : null;

    deltaMap.set(rwaId, { change24h, change7d });
  }

  return assets.map((asset) => {
    const delta = deltaMap.get(asset.rwaId);
    if (!delta) return asset;
    return {
      ...asset,
      percentChange24h: delta.change24h,
      percentChange7d: delta.change7d,
    };
  });
}

function parseV1CryptoAsRwa(
  body: Record<string, unknown>,
  source: "cmc-v1-category" | "cmc-v1-listings",
  filterRwaOnly: boolean
): RwaAsset[] {
  const data = body.data;
  const dataObj = asRecord(data);
  let coins: unknown[] = [];

  if (Array.isArray(data)) {
    coins = data;
  } else if (dataObj && Array.isArray(dataObj.coins)) {
    coins = dataObj.coins;
  }

  const now = new Date().toISOString();
  const results: RwaAsset[] = [];

  for (let i = 0; i < coins.length; i++) {
    const coin = asRecord(coins[i]);
    if (!coin) continue;

    const tags = Array.isArray(coin.tags)
      ? coin.tags.filter((t): t is string => typeof t === "string")
      : [];
    const symbol = asString(coin.symbol) || "";
    const name = asString(coin.name) || "";

    if (filterRwaOnly) {
      const lowerTags = tags.map((t) => t.toLowerCase());
      const matchesTag = lowerTags.some((t) =>
        RWA_TAG_KEYWORDS.some((kw) => t.includes(kw))
      );
      const matchesSymbol = KNOWN_RWA_SYMBOLS.has(symbol.toUpperCase());
      if (!matchesTag && !matchesSymbol) continue;
    }

    const id = asNumber(coin.id) ?? i + 1;
    const quoteMap = asRecord(coin.quote);
    const usd = asRecord(quoteMap?.USD);
    const price = asNumber(usd?.price) ?? 0;
    const marketCap = asNumber(usd?.market_cap) ?? 0;
    const volume24h = asNumber(usd?.volume_24h) ?? 0;
    const percentChange1h = asNumber(usd?.percent_change_1h);
    const percentChange24h = asNumber(usd?.percent_change_24h) ?? 0;
    const percentChange7d = asNumber(usd?.percent_change_7d);
    const liquidityRatio = marketCap > 0 ? (volume24h / marketCap) * 100 : 0;

    results.push({
      id: String(id),
      rwaId: id,
      rank: results.length + 1,
      name: name || symbol || `Asset #${id}`,
      symbol: symbol || `ASSET${id}`,
      slug: asString(coin.slug) || symbol.toLowerCase(),
      assetType: normalizeAssetType(undefined, tags, symbol),
      price,
      marketCap,
      volume24h,
      percentChange1h,
      percentChange24h,
      percentChange7d,
      liquidityRatio,
      hasTokens: true,
      tokenCount: 1,
      lastUpdated: asString(usd?.last_updated) ?? now,
      source,
    });
  }

  results.sort((a, b) => b.marketCap - a.marketCap);
  return results.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

function parseIssuersList(body: Record<string, unknown>): RwaIssuer[] {
  const data = body.data;
  const dataObj = asRecord(data);
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(dataObj?.issuers)
      ? dataObj.issuers
      : Array.isArray(dataObj?.items)
        ? dataObj.items
        : [];

  const issuers: RwaIssuer[] = [];
  for (const row of rawList) {
    const rec = asRecord(row);
    if (!rec) continue;
    const name = asString(rec.name);
    const numTokens = asNumber(rec.num_tokens) ?? asNumber(rec.token_count) ?? 0;
    if (!name || numTokens <= 0) continue;
    issuers.push({
      issuerId: asString(rec.issuer_id) || asString(rec.id) || name,
      name,
      numTokens,
      website: asString(rec.website),
    });
  }

  return issuers.sort((a, b) => b.numTokens - a.numTokens);
}

function parseGlobalMetrics(
  body: Record<string, unknown>
): GlobalMetrics | null {
  const data = asRecord(body.data);
  if (!data) return null;
  const quote = asRecord(data.quote);
  const usd = asRecord(quote?.USD);
  const totalMarketCapUsd = asNumber(usd?.total_market_cap);
  const totalVolume24hUsd = asNumber(usd?.total_volume_24h);
  if (totalMarketCapUsd === null || totalVolume24hUsd === null) return null;

  return {
    totalMarketCapUsd,
    totalVolume24hUsd,
    btcDominance: asNumber(data.btc_dominance) ?? 0,
    ethDominance: asNumber(data.eth_dominance) ?? 0,
    activeCryptocurrencies: asNumber(data.active_cryptocurrencies) ?? 0,
    marketCapChange24h:
      asNumber(usd?.total_market_cap_yesterday_percentage_change) ?? null,
    lastUpdated: asString(usd?.last_updated) ?? new Date().toISOString(),
    source: "cmc-v1-global",
  };
}

export function computeKpis(
  assets: RwaAsset[],
  totalUniverseCount: number,
  globalMetrics: GlobalMetrics | null
): RwaKpiSummary {
  const totalMarketCap = assets.reduce((sum, a) => sum + a.marketCap, 0);
  const totalVolume24h = assets.reduce((sum, a) => sum + a.volume24h, 0);
  const avgLiquidityRatio =
    totalMarketCap > 0 ? (totalVolume24h / totalMarketCap) * 100 : 0;

  const rwaShareOfGlobalCrypto =
    globalMetrics && globalMetrics.totalMarketCapUsd > 0 && totalMarketCap > 0
      ? (totalMarketCap / globalMetrics.totalMarketCapUsd) * 100
      : null;

  const eligibleGainers = assets.filter(
    (a) => a.marketCap >= 1_000_000 && Number.isFinite(a.percentChange24h)
  );
  const gainerPool = eligibleGainers.length > 0 ? eligibleGainers : assets;
  const topGainer =
    gainerPool.length > 0
      ? gainerPool.reduce((best, cur) =>
          cur.percentChange24h > best.percentChange24h ? cur : best
        )
      : null;

  const eligibleForLiquidity = assets.filter(
    (a) => a.marketCap >= 1_000_000 && a.volume24h > 0
  );
  const liqPool =
    eligibleForLiquidity.length > 0
      ? eligibleForLiquidity
      : assets.filter((a) => a.marketCap > 0);
  const highestLiquidity =
    liqPool.length > 0
      ? liqPool.reduce((best, cur) =>
          cur.liquidityRatio > best.liquidityRatio ? cur : best
        )
      : assets[0] ?? null;

  return {
    totalMarketCap,
    totalVolume24h,
    avgLiquidityRatio,
    rwaShareOfGlobalCrypto,
    trackedAssetCount: assets.length,
    totalUniverseCount: Math.max(totalUniverseCount, assets.length),
    topGainer,
    highestLiquidity,
  };
}

export async function getRwaDashboardData(options?: {
  assetType?: string | null;
  limit?: number;
  bypassCache?: boolean;
}): Promise<RwaDashboardPayload> {
  const assetType =
    options?.assetType && options.assetType !== "all" ? options.assetType : null;
  // CMC charges 1 credit per 250 assets; fetching 150 gives broad live tokenized coverage at 1 credit
  const limit = Math.min(250, Math.max(25, options?.limit ?? 150));
  const bypassCache = Boolean(options?.bypassCache);
  const cacheKey = `rwa-dashboard:${assetType || "all"}:${limit}`;

  const apiKey = getConfiguredApiKey();

  if (!apiKey) {
    const assets = getDemoAssets(assetType);
    const issuers = DEMO_ISSUERS;
    const globalMetrics = getDemoGlobalMetrics();
    const kpis = computeKpis(assets, assets.length, globalMetrics);
    return {
      mode: "demo",
      modeMessage:
        "Preview Mode — Add CMC_API_KEY in .env.local to stream live CoinMarketCap Pro API data.",
      fetchedAt: new Date().toISOString(),
      cacheTtlSeconds: CMC_CONFIG.cacheTtlSeconds,
      cached: false,
      cacheAgeSeconds: 0,
      activeEndpoint: CMC_CONFIG.endpoints.rwaList,
      assets,
      issuers,
      globalMetrics,
      kpis,
      evidence: buildDemoEvidence(assets, issuers, globalMetrics),
    };
  }

  if (!bypassCache) {
    const cached = serverCache.get<RwaDashboardPayload>(cacheKey);
    if (cached.hit && cached.value) {
      return {
        ...cached.value,
        cached: true,
        cacheAgeSeconds: cached.ageSeconds,
        evidence: cached.value.evidence.map((ev) => ({
          ...ev,
          cached: true,
          cacheTtlRemainingSec: cached.ttlRemainingSeconds,
        })),
      };
    }
  }

  const evidence: ApiEvidenceEntry[] = [];
  let assets: RwaAsset[] = [];
  let totalUniverseCount = 0;
  let activeEndpoint: string = CMC_CONFIG.endpoints.rwaList;
  let mode: "live" | "fallback" = "live";
  let modeMessage =
    "Connected to CoinMarketCap Pro API v5 Real-World Assets endpoints.";

  const [primaryRes, issuersRes, globalRes] = await Promise.all([
    callCmcApi(
      CMC_CONFIG.endpoints.rwaList,
      {
        start: 1,
        limit,
        convert: "USD",
        ...(assetType ? { asset_type: assetType } : {}),
      },
      "RWA Assets List (v5)",
      apiKey,
      "live"
    ),
    callCmcApi(
      CMC_CONFIG.endpoints.rwaIssuersList,
      { start: 1, limit: 50 },
      "RWA Issuers Directory (v5)",
      apiKey,
      "live"
    ),
    callCmcApi(
      CMC_CONFIG.endpoints.globalMetrics,
      { convert: "USD" },
      "Global Crypto Metrics (v1)",
      apiKey,
      "live"
    ),
  ]);

  evidence.push(primaryRes.evidence);

  if (primaryRes.ok && primaryRes.body) {
    const parsed = parseV5RwaList(primaryRes.body);
    assets = parsed.assets;
    totalUniverseCount = parsed.totalUniverseCount;

    // Enrich top 40 active tokenized RWA assets with real 24h & 7d % changes in ONE batch call
    if (assets.length > 0) {
      const topIds = assets
        .slice(0, 40)
        .map((a) => a.rwaId)
        .join(",");
      const histBatchRes = await callCmcApi(
        CMC_CONFIG.endpoints.rwaQuotesHistorical,
        {
          rwa_id: topIds,
          interval: "daily",
          count: 8,
          convert: "USD",
        },
        "RWA 24h/7d Deltas Batch (v5)",
        apiKey,
        "live"
      );
      evidence.push(histBatchRes.evidence);
      if (histBatchRes.ok && histBatchRes.body) {
        assets = applyHistoricalDeltas(assets, histBatchRes.body);
      }
    }
  }

  // Fallback chain if /v5/real-world-assets/assets/list is unavailable on current tier
  if (assets.length === 0) {
    mode = "fallback";
    const categoryRes = await callCmcApi(
      CMC_CONFIG.endpoints.fallbackCategory,
      {
        id: CMC_CONFIG.rwaCategoryId,
        start: 1,
        limit: 100,
        convert: "USD",
      },
      "Fallback 1: RWA Category (v1)",
      apiKey,
      "fallback"
    );
    evidence.push(categoryRes.evidence);

    if (categoryRes.ok && categoryRes.body) {
      assets = parseV1CryptoAsRwa(categoryRes.body, "cmc-v1-category", false);
      activeEndpoint = CMC_CONFIG.endpoints.fallbackCategory;
      modeMessage = "Live via CoinMarketCap RWA Category endpoint (v1 fallback).";
    } else {
      const listingsRes = await callCmcApi(
        CMC_CONFIG.endpoints.fallbackListings,
        {
          start: 1,
          limit: 200,
          convert: "USD",
        },
        "Fallback 2: Latest Listings RWA Filter (v1)",
        apiKey,
        "fallback"
      );
      evidence.push(listingsRes.evidence);

      if (listingsRes.ok && listingsRes.body) {
        assets = parseV1CryptoAsRwa(listingsRes.body, "cmc-v1-listings", true);
        activeEndpoint = CMC_CONFIG.endpoints.fallbackListings;
        modeMessage =
          "Live via CoinMarketCap Latest Listings filtered to RWA tokens (v1 fallback).";
      }
    }

    if (assetType && assets.length > 0) {
      assets = assets.filter((a) => a.assetType === assetType);
    }
    totalUniverseCount = assets.length;
  }

  let issuers: RwaIssuer[] = [];
  evidence.push(issuersRes.evidence);
  if (issuersRes.ok && issuersRes.body) {
    issuers = parseIssuersList(issuersRes.body);
  }

  let globalMetrics: GlobalMetrics | null = null;
  evidence.push(globalRes.evidence);
  if (globalRes.ok && globalRes.body) {
    globalMetrics = parseGlobalMetrics(globalRes.body);
  }

  const kpis = computeKpis(assets, totalUniverseCount, globalMetrics);
  const payload: RwaDashboardPayload = {
    mode,
    modeMessage,
    fetchedAt: new Date().toISOString(),
    cacheTtlSeconds: CMC_CONFIG.cacheTtlSeconds,
    cached: false,
    cacheAgeSeconds: 0,
    activeEndpoint,
    assets,
    issuers,
    globalMetrics,
    kpis,
    evidence,
  };

  if (assets.length > 0) {
    serverCache.set(cacheKey, payload, CMC_CONFIG.cacheTtlSeconds);
  }

  return payload;
}

export async function getGlobalMetricsData(bypassCache = false): Promise<{
  mode: "live" | "demo";
  cached: boolean;
  globalMetrics: GlobalMetrics | null;
  evidence: ApiEvidenceEntry;
}> {
  const cacheKey = "cmc-global-metrics";
  const apiKey = getConfiguredApiKey();

  if (!apiKey) {
    const gm = getDemoGlobalMetrics();
    const demoEv = buildDemoEvidence([], [], gm)[2];
    return {
      mode: "demo",
      cached: false,
      globalMetrics: gm,
      evidence: demoEv,
    };
  }

  if (!bypassCache) {
    const cached = serverCache.get<{
      globalMetrics: GlobalMetrics | null;
      evidence: ApiEvidenceEntry;
    }>(cacheKey);
    if (cached.hit && cached.value) {
      return {
        mode: "live",
        cached: true,
        globalMetrics: cached.value.globalMetrics,
        evidence: {
          ...cached.value.evidence,
          cached: true,
          cacheTtlRemainingSec: cached.ttlRemainingSeconds,
        },
      };
    }
  }

  const res = await callCmcApi(
    CMC_CONFIG.endpoints.globalMetrics,
    { convert: "USD" },
    "Global Crypto Metrics (v1)",
    apiKey,
    "live"
  );
  const globalMetrics = res.ok && res.body ? parseGlobalMetrics(res.body) : null;

  if (globalMetrics) {
    serverCache.set(
      cacheKey,
      { globalMetrics, evidence: res.evidence },
      CMC_CONFIG.cacheTtlSeconds
    );
  }

  return {
    mode: "live",
    cached: false,
    globalMetrics,
    evidence: res.evidence,
  };
}

function parseV5AssetMetadata(
  body: Record<string, unknown>,
  rwaId: number
): RwaAssetMetadata | null {
  const item = extractFirstV5RwaItem(body, rwaId);
  if (!item) return null;

  const about = asRecord(item.about);
  const urls = asRecord(item.urls) ?? asRecord(about?.urls);
  const websiteArr = Array.isArray(urls?.website) ? urls.website : null;

  return {
    rwaId: asNumber(item.rwa_id) ?? rwaId,
    name: asString(item.name) || `RWA #${rwaId}`,
    symbol: asString(item.symbol) || "RWA",
    slug: asString(item.slug) || String(rwaId),
    assetType: normalizeAssetType(item.asset_type),
    description:
      asString(about?.description) ?? asString(item.description) ?? null,
    logo: asString(about?.logo) ?? asString(item.logo) ?? null,
    website:
      asString(item.website) ??
      asString(about?.website) ??
      (websiteArr && typeof websiteArr[0] === "string" ? websiteArr[0] : null),
    primaryExchange: asString(item.primary_exchange),
    industry: asString(item.industry),
    country: asString(item.country),
    founded: asString(item.founded),
    employees: asNumber(item.employees),
    cik: asString(item.cik),
  };
}

function parseV5HistoricalQuotes(
  body: Record<string, unknown>,
  rwaId: number
): RwaHistoricalPoint[] {
  const item = extractFirstV5RwaItem(body, rwaId);
  const quotesArr = Array.isArray(item?.quotes)
    ? item.quotes
    : Array.isArray(item?.history)
      ? item.history
      : [];

  const points: RwaHistoricalPoint[] = [];
  for (const row of quotesArr) {
    const rec = asRecord(row);
    if (!rec) continue;
    const ts = asString(rec.timestamp) || asString(rec.time_close);
    if (!ts) continue;
    const quoteObj = asRecord(rec.quote);
    const usd = asRecord(quoteObj?.USD) ?? rec;
    const price =
      asNumber(usd?.average_tokenized_price) ?? asNumber(usd?.price) ?? 0;
    const marketCap =
      asNumber(usd?.tokenized_market_cap) ?? asNumber(usd?.market_cap) ?? 0;
    const volume24h =
      asNumber(usd?.tokenized_volume_24h) ?? asNumber(usd?.volume_24h) ?? 0;

    const dt = new Date(ts);
    points.push({
      timestamp: ts,
      label: Number.isNaN(dt.getTime())
        ? ts.slice(0, 10)
        : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      price,
      marketCap,
      volume24h,
    });
  }
  return points;
}

export async function getRwaAssetDetail(
  id: string,
  bypassCache = false
): Promise<RwaAssetDetailPayload> {
  const apiKey = getConfiguredApiKey();
  const cacheKey = `rwa-detail:${id}`;

  if (!apiKey) {
    const demo = getDemoAssetDetail(id);
    const now = new Date().toISOString();
    return {
      mode: "demo",
      fetchedAt: now,
      cached: false,
      asset: demo.asset,
      metadata: demo.metadata,
      tokens: demo.tokens,
      history: demo.history,
      evidence: [
        {
          id: `demo-detail-${id}`,
          label: "RWA Asset Quotes & Info (Preview Mode)",
          method: "GET",
          endpointUrl: `${CMC_CONFIG.baseUrl}${CMC_CONFIG.endpoints.rwaQuotesLatest}?rwa_id=${encodeURIComponent(id)}&convert=USD`,
          endpointPath: CMC_CONFIG.endpoints.rwaQuotesLatest,
          statusCode: 200,
          statusText: "PREVIEW",
          timestamp: now,
          latencyMs: 11,
          cmcElapsedMs: null,
          creditCount: 0,
          cached: false,
          cacheTtlRemainingSec: null,
          mode: "demo",
          headersRedacted: {
            Accept: "application/json",
            "X-CMC_PRO_API_KEY": "(not configured)",
          },
          responsePreview: {
            asset: demo.asset,
            tokens: demo.tokens,
            history_points: demo.history.length,
          },
        },
      ],
    };
  }

  if (!bypassCache) {
    const cached = serverCache.get<RwaAssetDetailPayload>(cacheKey);
    if (cached.hit && cached.value) {
      return {
        ...cached.value,
        cached: true,
        evidence: cached.value.evidence.map((ev) => ({
          ...ev,
          cached: true,
          cacheTtlRemainingSec: cached.ttlRemainingSeconds,
        })),
      };
    }
  }

  const numericId = Number.parseInt(id, 10);
  const queryParams = Number.isFinite(numericId)
    ? { rwa_id: numericId }
    : { rwa_slug: id };

  const [quotesRes, infoRes, historyRes] = await Promise.all([
    callCmcApi(
      CMC_CONFIG.endpoints.rwaQuotesLatest,
      { ...queryParams, convert: "USD" },
      `RWA Quotes Latest (#${id})`,
      apiKey,
      "live"
    ),
    callCmcApi(
      CMC_CONFIG.endpoints.rwaInfo,
      queryParams,
      `RWA Metadata (#${id})`,
      apiKey,
      "live"
    ),
    callCmcApi(
      CMC_CONFIG.endpoints.rwaQuotesHistorical,
      { ...queryParams, count: 14, interval: "daily", convert: "USD" },
      `RWA Historical 14D (#${id})`,
      apiKey,
      "live"
    ),
  ]);

  const evidence = [quotesRes.evidence, infoRes.evidence, historyRes.evidence];
  const metadata =
    infoRes.ok && infoRes.body
      ? parseV5AssetMetadata(infoRes.body, numericId || 0)
      : null;

  let asset: RwaAsset | null = null;
  let tokens: RwaUnderlyingToken[] = [];

  if (quotesRes.ok && quotesRes.body) {
    const item = extractFirstV5RwaItem(quotesRes.body, numericId || 0);
    if (item) {
      tokens = parseTokensArray(item.tokens);
      const listNormalized = parseV5RwaList({ data: { rwa_assets: [item] } });
      asset = listNormalized.assets[0] ?? null;
    }
  }

  const history =
    historyRes.ok && historyRes.body
      ? parseV5HistoricalQuotes(historyRes.body, numericId || 0)
      : [];

  // Compute accurate 24h/7d change on detail asset from 14D history
  if (asset && history.length >= 2) {
    const latest = history[history.length - 1].price;
    const prev = history[history.length - 2].price;
    const sevenDaysAgo = history[Math.max(0, history.length - 8)].price;
    asset = {
      ...asset,
      percentChange24h: prev > 0 ? ((latest - prev) / prev) * 100 : 0,
      percentChange7d:
        sevenDaysAgo > 0 ? ((latest - sevenDaysAgo) / sevenDaysAgo) * 100 : null,
    };
  }

  const payload: RwaAssetDetailPayload = {
    mode: quotesRes.ok || infoRes.ok ? "live" : "fallback",
    fetchedAt: new Date().toISOString(),
    cached: false,
    asset,
    metadata,
    tokens,
    history,
    evidence,
  };

  if (asset || metadata || history.length > 0) {
    serverCache.set(cacheKey, payload, CMC_CONFIG.cacheTtlSeconds);
  }

  return payload;
}
