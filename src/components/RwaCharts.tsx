"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ASSET_TYPE_META,
  CHART_COLORS,
  formatCompactUsd,
  formatPercent,
  formatPriceUsd,
  formatRatio,
} from "@/lib/format";
import type { RwaAsset, RwaIssuer } from "@/lib/types";

interface RwaChartsProps {
  assets: RwaAsset[];
  issuers: RwaIssuer[];
  onSelectAsset: (asset: RwaAsset) => void;
  onSelectIssuer: (issuerId: string, name: string) => void;
}

type DistributionTab = "top5" | "assetClass" | "issuers";

interface BarDatum {
  symbol: string;
  name: string;
  marketCap: number;
  volume24h: number;
  price: number;
  percentChange24h: number;
  liquidityRatio: number;
  assetType: RwaAsset["assetType"];
  raw: RwaAsset;
}

function CustomBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: BarDatum }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="min-w-[210px] rounded-md border border-zinc-700 bg-[#0D1016] p-3 text-xs shadow-xl">
      <div className="flex items-baseline justify-between gap-3 border-b border-zinc-800 pb-2">
        <span className="font-semibold text-zinc-100">{item.name}</span>
        <span className="font-mono text-[11px] text-zinc-400">
          {item.symbol}
        </span>
      </div>
      <div className="mt-2 space-y-1 font-mono text-[11px] tabular-nums">
        <div className="flex justify-between">
          <span className="text-zinc-400">Market Cap</span>
          <span className="text-zinc-100">
            {formatCompactUsd(item.marketCap)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">24h Volume</span>
          <span className="text-amber-400">
            {formatCompactUsd(item.volume24h)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Price</span>
          <span className="text-zinc-200">
            {formatPriceUsd(item.price)}{" "}
            <span
              className={
                item.percentChange24h >= 0
                  ? "text-emerald-400"
                  : "text-red-400"
              }
            >
              {formatPercent(item.percentChange24h)}
            </span>
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Vol / MCap</span>
          <span className="text-zinc-300">
            {formatRatio(item.liquidityRatio)}
          </span>
        </div>
      </div>
    </div>
  );
}

function CustomPieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload: { name: string; value: number; share: number; color: string };
  }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-md border border-zinc-700 bg-[#0D1016] px-3 py-2 text-xs shadow-xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-xs"
          style={{ backgroundColor: item.color }}
        />
        <span className="font-medium text-zinc-100">{item.name}</span>
      </div>
      <div className="mt-1 flex items-center gap-3 font-mono text-[11px] tabular-nums">
        <span className="text-zinc-300">{formatCompactUsd(item.value)}</span>
        <span className="text-zinc-100">{item.share.toFixed(1)}%</span>
      </div>
    </div>
  );
}

export function RwaCharts({
  assets,
  issuers,
  onSelectAsset,
  onSelectIssuer,
}: RwaChartsProps) {
  const [dualAxis, setDualAxis] = useState(true);
  const [tab, setTab] = useState<DistributionTab>("top5");

  const top10BarData = useMemo<BarDatum[]>(() => {
    return [...assets]
      .sort((a, b) => b.marketCap - a.marketCap)
      .slice(0, 10)
      .map((a) => ({
        symbol: a.symbol,
        name: a.name,
        marketCap: a.marketCap,
        volume24h: a.volume24h,
        price: a.price,
        percentChange24h: a.percentChange24h,
        liquidityRatio: a.liquidityRatio,
        assetType: a.assetType,
        raw: a,
      }));
  }, [assets]);

  const totalMcap = useMemo(
    () => assets.reduce((sum, a) => sum + a.marketCap, 0),
    [assets]
  );

  const top5ShareData = useMemo(() => {
    const sorted = [...assets].sort((a, b) => b.marketCap - a.marketCap);
    const top5 = sorted.slice(0, 5);
    const othersSum = sorted
      .slice(5)
      .reduce((sum, a) => sum + a.marketCap, 0);

    const slices = top5.map((a, idx) => ({
      name: `${a.symbol} — ${a.name}`,
      shortName: a.symbol,
      value: a.marketCap,
      share: totalMcap > 0 ? (a.marketCap / totalMcap) * 100 : 0,
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));

    if (othersSum > 0) {
      slices.push({
        name: `Others (${sorted.length - 5})`,
        shortName: "Others",
        value: othersSum,
        share: totalMcap > 0 ? (othersSum / totalMcap) * 100 : 0,
        color: "#334155",
      });
    }

    return slices;
  }, [assets, totalMcap]);

  const assetClassData = useMemo(() => {
    const map = new Map<RwaAsset["assetType"], number>();
    for (const a of assets) {
      map.set(a.assetType, (map.get(a.assetType) ?? 0) + a.marketCap);
    }
    return Array.from(map.entries())
      .map(([type, value]) => ({
        name: ASSET_TYPE_META[type].label,
        shortName: ASSET_TYPE_META[type].shortLabel,
        value,
        share: totalMcap > 0 ? (value / totalMcap) * 100 : 0,
        color: ASSET_TYPE_META[type].color,
      }))
      .sort((a, b) => b.value - a.value);
  }, [assets, totalMcap]);

  const activeDonutSlices =
    tab === "assetClass" ? assetClassData : top5ShareData;
  const maxIssuerTokens = issuers[0]?.numTokens || 1;

  return (
    <section
      aria-label="Market Structure Charts"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left: Top 10 Market Cap vs 24h Volume */}
      <div className="flex flex-col rounded-lg border border-zinc-800/90 bg-[#11141B] lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-zinc-200">
              Top 10 — Market Cap vs 24h Volume
            </h2>
            <div className="hidden items-center gap-3 text-[11px] text-zinc-400 sm:flex">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#3B82F6]" />
                MCap
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#D97706]" />
                24h Vol
              </span>
            </div>
          </div>

          <div className="inline-flex rounded-md border border-zinc-800 bg-[#0B0D11] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setDualAxis(true)}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition ${
                dualAxis
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Dual Axis
            </button>
            <button
              type="button"
              onClick={() => setDualAxis(false)}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition ${
                !dualAxis
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Shared
            </button>
          </div>
        </div>

        <div className="h-[296px] w-full p-4">
          {top10BarData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10BarData}
                margin={{ top: 6, right: dualAxis ? 4 : 8, left: 0, bottom: 0 }}
                barGap={2}
                onClick={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === "number"
                      ? state.activeTooltipIndex
                      : -1;
                  if (idx >= 0 && top10BarData[idx]) {
                    onSelectAsset(top10BarData[idx].raw);
                  }
                }}
              >
                <CartesianGrid
                  stroke="#1E232E"
                  strokeDasharray="2 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="symbol"
                  stroke="#71717A"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: "#27272A" }}
                />
                <YAxis
                  yAxisId="mcap"
                  stroke="#71717A"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactUsd(Number(v))}
                  width={60}
                />
                {dualAxis && (
                  <YAxis
                    yAxisId="vol"
                    orientation="right"
                    stroke="#A16207"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactUsd(Number(v))}
                    width={58}
                  />
                )}
                <Tooltip
                  content={<CustomBarTooltip />}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar
                  yAxisId="mcap"
                  dataKey="marketCap"
                  name="Market Cap"
                  fill="#3B82F6"
                  radius={[2, 2, 0, 0]}
                  maxBarSize={20}
                  className="cursor-pointer"
                />
                <Bar
                  yAxisId={dualAxis ? "vol" : "mcap"}
                  dataKey="volume24h"
                  name="24h Volume"
                  fill="#D97706"
                  radius={[2, 2, 0, 0]}
                  maxBarSize={20}
                  className="cursor-pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-zinc-500">
              No asset data available.
            </div>
          )}
        </div>
      </div>

      {/* Right: Market Share Donut / Asset Class / Issuers */}
      <div className="flex flex-col rounded-lg border border-zinc-800/90 bg-[#11141B] lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-zinc-200">
            {tab === "top5"
              ? "Market Share — Top 5 vs Others"
              : tab === "assetClass"
                ? "Share by Asset Class"
                : "Top RWA Issuers"}
          </h2>

          <div className="inline-flex rounded-md border border-zinc-800 bg-[#0B0D11] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTab("top5")}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition ${
                tab === "top5"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Top 5
            </button>
            <button
              type="button"
              onClick={() => setTab("assetClass")}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition ${
                tab === "assetClass"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Classes
            </button>
            {issuers.length > 0 && (
              <button
                type="button"
                onClick={() => setTab("issuers")}
                className={`cursor-pointer rounded px-2 py-0.5 font-medium transition ${
                  tab === "issuers"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Issuers
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center p-4">
          {tab === "issuers" ? (
            <div className="space-y-2.5">
              {issuers.slice(0, 7).map((issuer, idx) => {
                const pct = Math.max(
                  4,
                  Math.round((issuer.numTokens / maxIssuerTokens) * 100)
                );
                return (
                  <button
                    key={issuer.issuerId}
                    type="button"
                    onClick={() => onSelectIssuer(issuer.issuerId, issuer.name)}
                    className="group block w-full cursor-pointer space-y-1 rounded px-1.5 py-1 text-left transition hover:bg-[#161B25]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate text-zinc-200 group-hover:text-white">
                        <span className="mr-2 font-mono text-[11px] text-zinc-500">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {issuer.name}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                        {issuer.numTokens.toLocaleString("en-US")} tokens
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-xs bg-zinc-800/90">
                      <div
                        className="h-full bg-[#3B82F6]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="relative h-[220px] w-full">
                {activeDonutSlices.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={activeDonutSlices}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="60%"
                          outerRadius="86%"
                          paddingAngle={1.5}
                          stroke="#11141B"
                          strokeWidth={2}
                        >
                          {activeDonutSlices.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomPieTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Total
                      </span>
                      <span className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                        {formatCompactUsd(totalMcap)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                    No data
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {activeDonutSlices.map((slice) => (
                  <div
                    key={slice.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-xs"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span
                        className="truncate text-zinc-300"
                        title={slice.name}
                      >
                        {slice.shortName}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span className="text-zinc-500">
                        {formatCompactUsd(slice.value)}
                      </span>
                      <span className="w-10 text-right font-medium text-zinc-100">
                        {slice.share.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
