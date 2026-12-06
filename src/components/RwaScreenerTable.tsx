"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Download,
  Search,
  X,
} from "lucide-react";
import {
  ASSET_TYPE_META,
  formatCompactUsd,
  formatPercent,
  formatPriceUsd,
  formatRatio,
} from "@/lib/format";
import type { RwaAsset, RwaAssetType } from "@/lib/types";

interface RwaScreenerTableProps {
  assets: RwaAsset[];
  onSelectAsset: (asset: RwaAsset) => void;
}

type SortKey =
  | "rank"
  | "price"
  | "percentChange24h"
  | "percentChange7d"
  | "marketCap"
  | "volume24h"
  | "liquidityRatio";

type FilterPill = "all" | "top_gainers" | "high_liquidity" | RwaAssetType;

function SortIcon({
  column,
  sortKey,
  sortDir,
}: {
  column: SortKey;
  sortKey: SortKey;
  sortDir: "asc" | "desc";
}) {
  if (sortKey !== column) {
    return <ArrowUpDown className="h-3 w-3 text-zinc-600" />;
  }
  return sortDir === "asc" ? (
    <ArrowUp className="h-3 w-3 text-zinc-100" />
  ) : (
    <ArrowDown className="h-3 w-3 text-zinc-100" />
  );
}

export function RwaScreenerTable({
  assets,
  onSelectAsset,
}: RwaScreenerTableProps) {
  const [search, setSearch] = useState("");
  const [activePill, setActivePill] = useState<FilterPill>("all");
  const [sortKey, setSortKey] = useState<SortKey>("marketCap");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const maxMarketCap = useMemo(
    () => Math.max(1, ...assets.map((a) => a.marketCap)),
    [assets]
  );

  // Dynamically expose only asset classes present in the active dataset
  const filterPills = useMemo(() => {
    const presentTypes = new Set<RwaAssetType>(assets.map((a) => a.assetType));
    const orderedTypes: RwaAssetType[] = [
      "commodity",
      "stock",
      "government_security",
      "etf",
      "currency",
      "real_estate",
    ];
    const pills: Array<{ id: FilterPill; label: string }> = [
      { id: "all", label: "All" },
      { id: "top_gainers", label: "Top Gainers" },
      { id: "high_liquidity", label: "High Liquidity" },
    ];
    for (const type of orderedTypes) {
      if (presentTypes.has(type)) {
        pills.push({ id: type, label: ASSET_TYPE_META[type].label });
      }
    }
    return pills;
  }, [assets]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "rank" ? "asc" : "desc");
    }
  };

  const handlePillChange = (pill: FilterPill) => {
    setActivePill(pill);
    if (pill === "top_gainers") {
      setSortKey("percentChange24h");
      setSortDir("desc");
    } else if (pill === "high_liquidity") {
      setSortKey("liquidityRatio");
      setSortDir("desc");
    } else if (pill === "all") {
      setSortKey("marketCap");
      setSortDir("desc");
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = assets.filter((asset) => {
      if (q) {
        const matchesName = asset.name.toLowerCase().includes(q);
        const matchesSymbol = asset.symbol.toLowerCase().includes(q);
        const matchesType = ASSET_TYPE_META[asset.assetType].label
          .toLowerCase()
          .includes(q);
        if (!matchesName && !matchesSymbol && !matchesType) return false;
      }

      if (activePill === "top_gainers") {
        return asset.percentChange24h > 0;
      }
      if (activePill === "high_liquidity") {
        return asset.liquidityRatio >= 10;
      }
      if (activePill !== "all") {
        return asset.assetType === activePill;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const valA = a[sortKey] ?? -Infinity;
      const valB = b[sortKey] ?? -Infinity;
      const diff = Number(valA) - Number(valB);
      return sortDir === "asc" ? diff : -diff;
    });
  }, [assets, search, activePill, sortKey, sortDir]);

  const handleExportCsv = () => {
    const header = [
      "Rank",
      "Name",
      "Symbol",
      "AssetType",
      "PriceUSD",
      "Change24hPct",
      "Change7dPct",
      "MarketCapUSD",
      "Volume24hUSD",
      "VolToMCapPct",
    ];
    const rows = filteredAndSorted.map((a) => [
      a.rank,
      `"${a.name.replace(/"/g, '""')}"`,
      a.symbol,
      a.assetType,
      a.price,
      a.percentChange24h.toFixed(4),
      a.percentChange7d !== null ? a.percentChange7d.toFixed(4) : "",
      a.marketCap,
      a.volume24h,
      a.liquidityRatio.toFixed(2),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rwa-pulse-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="RWA Screener"
      className="overflow-hidden rounded-lg border border-zinc-800/90 bg-[#11141B]"
    >
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-zinc-800/80 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-1 text-xs font-semibold uppercase tracking-[0.05em] text-zinc-200">
            RWA Screener
          </h2>
          <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
            {filteredAndSorted.length} / {assets.length}
          </span>
          <span className="mx-1 hidden h-3.5 w-px bg-zinc-800 sm:inline-block" />
          <div className="flex flex-wrap items-center gap-1">
            {filterPills.map((pill) => {
              const active = activePill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handlePillChange(pill.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "bg-zinc-100 text-zinc-950"
                      : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter ticker or name..."
              aria-label="Filter RWA assets"
              className="w-full rounded-md border border-zinc-800 bg-[#0B0D11] py-1.5 pl-8 pr-7 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-[#0B0D11] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden sm:inline">CSV</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800/90 bg-[#0D1016] text-[11px] font-medium uppercase tracking-[0.04em] text-zinc-500">
              <th className="w-12 py-2.5 pl-4 pr-2">
                <button
                  type="button"
                  onClick={() => handleSort("rank")}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>#</span>
                  <SortIcon column="rank" sortKey={sortKey} sortDir={sortDir} />
                </button>
              </th>
              <th className="px-3 py-2.5">Asset</th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("price")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>Price</span>
                  <SortIcon
                    column="price"
                    sortKey={sortKey}
                    sortDir={sortDir}
                  />
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("percentChange24h")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>24h %</span>
                  <SortIcon
                    column="percentChange24h"
                    sortKey={sortKey}
                    sortDir={sortDir}
                  />
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("percentChange7d")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>7d %</span>
                  <SortIcon
                    column="percentChange7d"
                    sortKey={sortKey}
                    sortDir={sortDir}
                  />
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("marketCap")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>Market Cap</span>
                  <SortIcon
                    column="marketCap"
                    sortKey={sortKey}
                    sortDir={sortDir}
                  />
                </button>
              </th>
              <th className="px-3 py-2.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("volume24h")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>24h Volume</span>
                  <SortIcon
                    column="volume24h"
                    sortKey={sortKey}
                    sortDir={sortDir}
                  />
                </button>
              </th>
              <th className="py-2.5 pl-3 pr-4 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("liquidityRatio")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1 hover:text-zinc-200"
                >
                  <span>Vol / MCap</span>
                  <SortIcon
                    column="liquidityRatio"
                    sortKey={sortKey}
                    sortDir={sortDir}
                  />
                </button>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/60">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-10 text-center text-xs text-zinc-500"
                >
                  No RWA assets match the current filter.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((asset, index) => {
                const typeMeta = ASSET_TYPE_META[asset.assetType];
                const mcapBarPct = Math.max(
                  2,
                  Math.round((asset.marketCap / maxMarketCap) * 100)
                );
                const isUp24h = asset.percentChange24h > 0;
                const isDown24h = asset.percentChange24h < 0;
                const isUp7d = (asset.percentChange7d ?? 0) > 0;
                const isDown7d = (asset.percentChange7d ?? 0) < 0;

                return (
                  <tr
                    key={`${asset.id}-${index}`}
                    onClick={() => onSelectAsset(asset)}
                    className="group cursor-pointer transition hover:bg-[#161B25]"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono text-[11px] text-zinc-500 tabular-nums">
                      {asset.rank}
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex min-w-[54px] justify-center rounded border border-zinc-800 bg-[#0B0D11] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100">
                          {asset.symbol}
                        </span>
                        <span className="truncate font-medium text-zinc-200 group-hover:text-white">
                          {asset.name}
                        </span>
                        <span
                          className={`hidden rounded px-1.5 py-0.5 text-[10px] font-medium sm:inline-block ${typeMeta.badgeClass}`}
                        >
                          {typeMeta.shortLabel}
                        </span>
                        <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-700 opacity-0 transition group-hover:opacity-100" />
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right font-mono text-zinc-100 tabular-nums">
                      {formatPriceUsd(asset.price)}
                    </td>

                    <td
                      className={`px-3 py-2.5 text-right font-mono font-medium tabular-nums ${
                        isUp24h
                          ? "text-emerald-400"
                          : isDown24h
                            ? "text-red-400"
                            : "text-zinc-500"
                      }`}
                    >
                      {formatPercent(asset.percentChange24h)}
                    </td>

                    <td
                      className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                        asset.percentChange7d === null
                          ? "text-zinc-600"
                          : isUp7d
                            ? "text-emerald-400/90"
                            : isDown7d
                              ? "text-red-400/90"
                              : "text-zinc-500"
                      }`}
                    >
                      {formatPercent(asset.percentChange7d)}
                    </td>

                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      <div className="ml-auto flex max-w-[120px] flex-col items-end">
                        <span className="font-medium text-zinc-100">
                          {formatCompactUsd(asset.marketCap)}
                        </span>
                        <div className="mt-1 h-[3px] w-full overflow-hidden rounded-xs bg-zinc-800/80">
                          <div
                            className="h-full bg-[#3B82F6]/80"
                            style={{ width: `${mcapBarPct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right font-mono text-zinc-300 tabular-nums">
                      {formatCompactUsd(asset.volume24h)}
                    </td>

                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums">
                      <span
                        className={
                          asset.liquidityRatio >= 20
                            ? "font-semibold text-amber-400"
                            : asset.liquidityRatio >= 8
                              ? "text-zinc-200"
                              : "text-zinc-500"
                        }
                      >
                        {formatRatio(asset.liquidityRatio)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
