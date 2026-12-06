"use client";

import { ArrowUpRight } from "lucide-react";
import {
  formatCompactUsd,
  formatPercent,
  formatPriceUsd,
  formatRatio,
} from "@/lib/format";
import type { GlobalMetrics, RwaAsset, RwaKpiSummary } from "@/lib/types";

interface KpiCardsProps {
  kpis: RwaKpiSummary;
  globalMetrics: GlobalMetrics | null;
  onSelectAsset: (asset: RwaAsset) => void;
}

export function KpiCards({
  kpis,
  globalMetrics,
  onSelectAsset,
}: KpiCardsProps) {
  const topGainer = kpis.topGainer;
  const highestLiq = kpis.highestLiquidity;

  return (
    <section
      aria-label="Key Market Metrics"
      className="grid grid-cols-1 divide-y divide-zinc-800/90 overflow-hidden rounded-lg border border-zinc-800/90 bg-[#11141B] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
    >
      {/* 1. Total RWA Market Cap */}
      <div className="flex flex-col justify-between p-4 sm:border-b sm:border-r sm:border-zinc-800/90 lg:border-b-0 lg:border-r-0">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-500">
          <span>Total RWA Market Cap</span>
          {kpis.rwaShareOfGlobalCrypto !== null && (
            <span className="font-mono text-zinc-400 tabular-nums">
              {kpis.rwaShareOfGlobalCrypto.toFixed(2)}% crypto
            </span>
          )}
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
          {formatCompactUsd(kpis.totalMarketCap)}
        </p>
        <p className="mt-2 text-xs text-zinc-500 tabular-nums">
          {kpis.trackedAssetCount} tokenized assets ·{" "}
          {kpis.totalUniverseCount.toLocaleString("en-US")} tracked in CMC v5
        </p>
      </div>

      {/* 2. Total 24h Volume */}
      <div className="flex flex-col justify-between p-4 sm:border-b sm:border-zinc-800/90 lg:border-b-0">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-500">
          <span>Total 24h Volume</span>
          <span className="font-mono text-zinc-400 tabular-nums">
            {formatRatio(kpis.avgLiquidityRatio)} turnover
          </span>
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
          {formatCompactUsd(kpis.totalVolume24h)}
        </p>
        <p className="mt-2 text-xs text-zinc-500 tabular-nums">
          {globalMetrics && globalMetrics.totalVolume24hUsd > 0
            ? `${((kpis.totalVolume24h / globalMetrics.totalVolume24hUsd) * 100).toFixed(2)}% of global 24h crypto volume`
            : "Aggregate 24h tokenized volume"}
        </p>
      </div>

      {/* 3. Top 24h Gainer */}
      <button
        type="button"
        onClick={() => topGainer && onSelectAsset(topGainer)}
        disabled={!topGainer}
        className="group flex cursor-pointer flex-col justify-between p-4 text-left transition hover:bg-[#161B25] disabled:cursor-default sm:border-r sm:border-zinc-800/90 lg:border-r-0"
      >
        <div className="flex w-full items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-500">
          <span>Top 24h Gainer</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:text-zinc-300" />
        </div>
        {topGainer ? (
          <>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-semibold tracking-tight text-zinc-100">
                {topGainer.symbol}
              </span>
              <span
                className={`font-mono text-sm font-medium tabular-nums ${
                  topGainer.percentChange24h >= 0
                    ? "text-emerald-400"
                    : "text-red-400"
                }`}
              >
                {formatPercent(topGainer.percentChange24h)}
              </span>
            </div>
            <p className="mt-2 truncate text-xs text-zinc-500 tabular-nums">
              {topGainer.name} · {formatPriceUsd(topGainer.price)}
            </p>
          </>
        ) : (
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-600">
            —
          </p>
        )}
      </button>

      {/* 4. Highest Liquidity Ratio */}
      <button
        type="button"
        onClick={() => highestLiq && onSelectAsset(highestLiq)}
        disabled={!highestLiq}
        className="group flex cursor-pointer flex-col justify-between p-4 text-left transition hover:bg-[#161B25] disabled:cursor-default"
      >
        <div className="flex w-full items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-500">
          <span>Highest Liquidity Ratio</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:text-zinc-300" />
        </div>
        {highestLiq ? (
          <>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
                {formatRatio(highestLiq.liquidityRatio)}
              </span>
              <span className="font-mono text-sm font-medium text-amber-400">
                {highestLiq.symbol}
              </span>
            </div>
            <p className="mt-2 truncate text-xs text-zinc-500 tabular-nums">
              Vol {formatCompactUsd(highestLiq.volume24h)} / MCap{" "}
              {formatCompactUsd(highestLiq.marketCap)}
            </p>
          </>
        ) : (
          <p className="mt-2 font-mono text-2xl font-semibold text-zinc-600">
            —
          </p>
        )}
      </button>
    </section>
  );
}
