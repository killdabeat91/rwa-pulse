"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, Loader2, Search } from "lucide-react";
import {
  ASSET_TYPE_META,
  formatPercent,
  formatPriceUsd,
} from "@/lib/format";
import type {
  ApiEvidenceEntry,
  RwaAsset,
  RwaComparePayload,
  RwaMapEntry,
  RwaMapSearchPayload,
  RwaSpreadOpportunity,
} from "@/lib/types";

interface RwaAlphaLabProps {
  assets: RwaAsset[];
  spreads: RwaSpreadOpportunity[];
  onSelectAssetById: (
    rwaId: number,
    fallback?: { symbol: string; name: string; assetType?: RwaAsset["assetType"] }
  ) => void;
  onSelectIssuer: (issuerId: string, name: string) => void;
  onEvidenceReceived: (entries: ApiEvidenceEntry[]) => void;
}

type LabTab = "spreads" | "compare" | "map";

const QUICK_MAP_TICKERS = ["GOLD", "NVDA", "SPCX", "AAPL", "TSLA", "AMZN", "COIN", "MSTR"];

export function RwaAlphaLab({
  assets,
  spreads,
  onSelectAssetById,
  onSelectIssuer,
  onEvidenceReceived,
}: RwaAlphaLabProps) {
  const [tab, setTab] = useState<LabTab>("spreads");

  // Compare tab state
  const defaultIdA = assets[0]?.rwaId ?? 1;
  const defaultIdB = assets[1]?.rwaId ?? 2;
  const [compareIdA, setCompareIdA] = useState<number>(defaultIdA);
  const [compareIdB, setCompareIdB] = useState<number>(defaultIdB);
  const [compareState, setCompareState] = useState<{
    key: string;
    payload: RwaComparePayload | null;
    done: boolean;
  } | null>(null);

  // Map lookup tab state
  const [mapQuery, setMapQuery] = useState("");
  const [mapLoading, setMapLoading] = useState(false);
  const [mapResult, setMapResult] = useState<RwaMapSearchPayload | null>(null);

  const compareKey = `${compareIdA}:${compareIdB}`;

  useEffect(() => {
    if (tab !== "compare" || compareIdA === compareIdB) return;

    let cancelled = false;
    fetch(`/api/cmc/compare?ids=${compareIdA},${compareIdB}`)
      .then((res) => res.json())
      .then((data: RwaComparePayload) => {
        if (cancelled) return;
        setCompareState({ key: compareKey, payload: data, done: true });
        if (Array.isArray(data.evidence) && data.evidence.length > 0) {
          onEvidenceReceived(data.evidence);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCompareState({ key: compareKey, payload: null, done: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tab, compareIdA, compareIdB, compareKey, onEvidenceReceived]);

  const compareLoading =
    tab === "compare" &&
    compareIdA !== compareIdB &&
    (!compareState || compareState.key !== compareKey || !compareState.done);
  const compareData =
    compareState?.key === compareKey ? compareState.payload : null;

  const selectableAssets = useMemo(() => assets.slice(0, 40), [assets]);

  const presetPairs = useMemo(() => {
    const findId = (sym: string) =>
      assets.find((a) => a.symbol.toUpperCase() === sym)?.rwaId;
    const candidates: Array<{ label: string; a?: number; b?: number }> = [
      { label: "GOLD vs NVDA", a: findId("GOLD") ?? findId("XAU"), b: findId("NVDA") },
      { label: "NVDA vs GOOGL", a: findId("NVDA"), b: findId("GOOGL") },
      { label: "GOLD vs SPCX", a: findId("GOLD"), b: findId("SPCX") },
      { label: "NVDA vs TSLA", a: findId("NVDA"), b: findId("TSLA") },
    ];
    return candidates.filter(
      (c): c is { label: string; a: number; b: number } =>
        typeof c.a === "number" && typeof c.b === "number" && c.a !== c.b
    );
  }, [assets]);

  const runMapSearch = async (queryText: string) => {
    setMapQuery(queryText);
    setMapLoading(true);
    try {
      const res = await fetch(
        `/api/cmc/map?q=${encodeURIComponent(queryText.trim())}`
      );
      const data: RwaMapSearchPayload = await res.json();
      setMapResult(data);
      if (Array.isArray(data.evidence) && data.evidence.length > 0) {
        onEvidenceReceived(data.evidence);
      }
    } catch {
      setMapResult(null);
    } finally {
      setMapLoading(false);
    }
  };

  return (
    <section
      aria-label="RWA Alpha Analytics"
      className="overflow-hidden rounded-lg border border-zinc-800/90 bg-[#11141B]"
    >
      {/* Unified Header + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab("spreads")}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
              tab === "spreads"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200"
            }`}
          >
            Cross-Issuer Spread Radar
            {spreads.length > 0 && (
              <span
                className={`ml-1.5 font-mono text-[10px] ${
                  tab === "spreads" ? "text-zinc-700" : "text-zinc-500"
                }`}
              >
                {spreads.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("compare")}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
              tab === "compare"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200"
            }`}
          >
            Compare 2 Assets (14D)
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("map");
              if (!mapResult && !mapLoading) {
                void runMapSearch("");
              }
            }}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
              tab === "map"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200"
            }`}
          >
            7,800+ RWA Map
            <span
              className={`ml-1.5 font-mono text-[10px] ${
                tab === "map" ? "text-zinc-700" : "text-zinc-500"
              }`}
            >
              0 cr
            </span>
          </button>
        </div>

        <span className="font-mono text-[11px] text-zinc-500">
          {tab === "spreads"
            ? "1:1 comparable wrappers · /v5/real-world-assets/quotes/latest"
            : tab === "compare"
              ? "Indexed 14D % return · /v5/real-world-assets/quotes/historical"
              : "Zero-credit canonical lookup · /v5/real-world-assets/map"}
        </span>
      </div>

      {/* TAB 1: Cross-Issuer Wrapper Spread Radar */}
      {tab === "spreads" && (
        <div className="overflow-x-auto">
          {spreads.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-zinc-500">
              No multi-wrapper spreads detected in the current batch.
            </div>
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800/90 bg-[#0D1016] text-[11px] font-medium uppercase tracking-[0.04em] text-zinc-500">
                  <th className="py-2.5 pl-4 pr-3">Underlying RWA</th>
                  <th className="px-3 py-2.5">Cheapest Wrapper</th>
                  <th className="px-3 py-2.5">Highest Wrapper</th>
                  <th className="px-3 py-2.5 text-right">Spread</th>
                  <th className="px-3 py-2.5">Issuer Dispersion</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">
                    Dominant Issuer
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {spreads.slice(0, 8).map((item) => {
                  const highSpread = item.spreadBps >= 50;
                  const range = Math.max(
                    0.0001,
                    item.priciest.price - item.cheapest.price
                  );

                  return (
                    <tr
                      key={item.rwaId}
                      className="transition hover:bg-[#161B25]"
                    >
                      {/* Underlying */}
                      <td className="py-2.5 pl-4 pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectAssetById(item.rwaId, {
                              symbol: item.symbol,
                              name: item.name,
                              assetType: item.assetType,
                            })
                          }
                          className="group flex cursor-pointer items-center gap-2 text-left"
                        >
                          <span className="rounded border border-zinc-800 bg-[#0B0D11] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100">
                            {item.symbol}
                          </span>
                          <div>
                            <p className="font-medium text-zinc-200 group-hover:text-white">
                              {item.name}
                            </p>
                            <p className="font-mono text-[10px] text-zinc-500">
                              {item.comparableCount} comparable
                              {item.excludedOutliersCount > 0
                                ? ` · ${item.excludedOutliersCount} unit-diff filtered`
                                : ""}
                            </p>
                          </div>
                        </button>
                      </td>

                      {/* Cheapest Wrapper */}
                      <td className="px-3 py-2.5">
                        <div className="font-mono text-zinc-100 tabular-nums">
                          <span className="font-semibold">
                            {item.cheapest.symbol}
                          </span>
                          <span className="ml-2 text-emerald-400">
                            {formatPriceUsd(item.cheapest.price)}
                          </span>
                        </div>
                        {item.cheapest.issuerId ? (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectIssuer(
                                item.cheapest.issuerId!,
                                item.cheapest.issuerName
                              )
                            }
                            className="mt-0.5 cursor-pointer text-[11px] text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
                          >
                            {item.cheapest.issuerName}
                          </button>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {item.cheapest.issuerName}
                          </p>
                        )}
                      </td>

                      {/* Priciest Wrapper */}
                      <td className="px-3 py-2.5">
                        <div className="font-mono text-zinc-100 tabular-nums">
                          <span className="font-semibold">
                            {item.priciest.symbol}
                          </span>
                          <span className="ml-2 text-zinc-300">
                            {formatPriceUsd(item.priciest.price)}
                          </span>
                        </div>
                        {item.priciest.issuerId ? (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectIssuer(
                                item.priciest.issuerId!,
                                item.priciest.issuerName
                              )
                            }
                            className="mt-0.5 cursor-pointer text-[11px] text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
                          >
                            {item.priciest.issuerName}
                          </button>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {item.priciest.issuerName}
                          </p>
                        )}
                      </td>

                      {/* Spread */}
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 font-semibold ${
                            highSpread
                              ? "bg-amber-950/70 text-amber-400"
                              : "bg-zinc-800/80 text-zinc-300"
                          }`}
                        >
                          +{item.spreadBps} bps
                        </span>
                        <p className="mt-0.5 text-[10px] text-zinc-500">
                          +{item.spreadPct.toFixed(2)}%
                        </p>
                      </td>

                      {/* Visual price dispersion track */}
                      <td className="px-3 py-2.5">
                        <div className="relative flex h-5 w-36 items-center">
                          <div className="h-[2px] w-full bg-zinc-800" />
                          {item.wrappers.map((w, idx) => {
                            const leftPct = Math.min(
                              100,
                              Math.max(
                                0,
                                ((w.price - item.cheapest.price) / range) * 100
                              )
                            );
                            const isMin = idx === 0;
                            const isMax = idx === item.wrappers.length - 1;
                            return (
                              <span
                                key={`${w.symbol}-${idx}`}
                                title={`${w.symbol} (${w.issuerName}): ${formatPriceUsd(w.price)} (+${w.premiumVsMinBps} bps)`}
                                style={{ left: `${leftPct}%` }}
                                className={`absolute -ml-1.5 h-2.5 w-2.5 rounded-full border border-[#11141B] ${
                                  isMin
                                    ? "bg-emerald-400"
                                    : isMax
                                      ? "bg-amber-400"
                                      : "bg-[#3B82F6]"
                                }`}
                              />
                            );
                          })}
                        </div>
                      </td>

                      {/* Dominant Issuer */}
                      <td className="py-2.5 pl-3 pr-4 text-right font-mono text-[11px] tabular-nums">
                        {item.dominantIssuer ? (
                          <>
                            <p className="font-sans font-medium text-zinc-300">
                              {item.dominantIssuer.name}
                            </p>
                            <p className="text-zinc-500">
                              {item.dominantIssuer.sharePct.toFixed(1)}% share
                            </p>
                          </>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 2: Compare 2 Assets (14D Indexed % Return) */}
      {tab === "compare" && (
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#3B82F6]" />
                <select
                  aria-label="Compare Asset A"
                  value={compareIdA}
                  onChange={(e) => setCompareIdA(Number(e.target.value))}
                  className="rounded-md border border-zinc-800 bg-[#0B0D11] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-600 focus:outline-none"
                >
                  {selectableAssets.map((a) => (
                    <option key={a.rwaId} value={a.rwaId}>
                      {a.symbol} — {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <span className="font-mono text-[11px] text-zinc-500">vs</span>

              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#D97706]" />
                <select
                  aria-label="Compare Asset B"
                  value={compareIdB}
                  onChange={(e) => setCompareIdB(Number(e.target.value))}
                  className="rounded-md border border-zinc-800 bg-[#0B0D11] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-600 focus:outline-none"
                >
                  {selectableAssets.map((a) => (
                    <option key={a.rwaId} value={a.rwaId}>
                      {a.symbol} — {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              {presetPairs.map((pair) => (
                <button
                  key={pair.label}
                  type="button"
                  onClick={() => {
                    setCompareIdA(pair.a);
                    setCompareIdB(pair.b);
                  }}
                  className="cursor-pointer rounded border border-zinc-800 bg-[#0B0D11] px-2 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
                >
                  {pair.label}
                </button>
              ))}
            </div>
          </div>

          {/* Performance Readout Strip */}
          {compareData?.assetA && compareData?.assetB && (
            <div className="grid grid-cols-1 divide-y divide-zinc-800 overflow-hidden rounded-md border border-zinc-800 bg-[#0D1016] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-medium text-zinc-300">
                  <span className="h-2 w-2 rounded-xs bg-[#3B82F6]" />
                  {compareData.assetA.symbol} (14D)
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    compareData.assetA.returnPct >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {formatPercent(compareData.assetA.returnPct)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-medium text-zinc-300">
                  <span className="h-2 w-2 rounded-xs bg-[#D97706]" />
                  {compareData.assetB.symbol} (14D)
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    compareData.assetB.returnPct >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {formatPercent(compareData.assetB.returnPct)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="text-zinc-500">Relative Spread (A − B)</span>
                <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                  {formatPercent(compareData.outperformancePct)}
                </span>
              </div>
            </div>
          )}

          {/* Line Chart */}
          <div className="h-[250px] w-full">
            {compareIdA === compareIdB ? (
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                Select two distinct RWA assets to compare.
              </div>
            ) : compareLoading ? (
              <div className="flex h-full items-center justify-center gap-2 text-xs text-zinc-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />
                Fetching 14-day indexed series from CoinMarketCap v5...
              </div>
            ) : compareData && compareData.series.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={compareData.series}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#1E232E"
                    strokeDasharray="2 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#71717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#27272A" }}
                  />
                  <YAxis
                    stroke="#71717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    tickFormatter={(v) => `${Number(v) > 0 ? "+" : ""}${v}%`}
                  />
                  <ReferenceLine
                    y={0}
                    stroke="#3F3F46"
                    strokeDasharray="3 3"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0B0D11",
                      border: "1px solid #27272A",
                      borderRadius: "6px",
                      fontSize: "11px",
                    }}
                    formatter={(value, name) => [
                      formatPercent(Number(value)),
                      String(name),
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="returnA"
                    name={compareData.assetA?.symbol ?? "Asset A"}
                    stroke="#3B82F6"
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="returnB"
                    name={compareData.assetB?.symbol ?? "Asset B"}
                    stroke="#D97706"
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                Historical data unavailable for this pair.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Zero-Credit 7,800+ RWA Universe Lookup */}
      {tab === "map" && (
        <div className="space-y-3 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runMapSearch(mapQuery);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={mapQuery}
                onChange={(e) => setMapQuery(e.target.value)}
                placeholder="Enter any RWA ticker (e.g. AMZN, COIN, NFLX, SPY)..."
                className="w-full rounded-md border border-zinc-800 bg-[#0B0D11] py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={mapLoading}
              className="cursor-pointer rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
            >
              {mapLoading ? "Searching..." : "Resolve Ticker"}
            </button>

            <div className="flex flex-wrap items-center gap-1">
              {QUICK_MAP_TICKERS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => void runMapSearch(sym)}
                  className="cursor-pointer rounded border border-zinc-800 bg-[#0B0D11] px-2 py-1 font-mono text-[10px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                >
                  {sym}
                </button>
              ))}
            </div>
          </form>

          {mapLoading ? (
            <div className="flex items-center gap-2 py-6 text-xs text-zinc-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Querying /v5/real-world-assets/map (0 credits)...
            </div>
          ) : mapResult && mapResult.results.length > 0 ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {mapResult.results.slice(0, 12).map((entry: RwaMapEntry) => {
                const typeMeta = ASSET_TYPE_META[entry.assetType];
                return (
                  <button
                    key={entry.rwaId}
                    type="button"
                    onClick={() =>
                      onSelectAssetById(entry.rwaId, {
                        symbol: entry.symbol,
                        name: entry.name,
                        assetType: entry.assetType,
                      })
                    }
                    className="group flex cursor-pointer items-center justify-between gap-2 rounded-md border border-zinc-800 bg-[#0D1016] px-3 py-2.5 text-left transition hover:border-zinc-700 hover:bg-[#161B25]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-zinc-100">
                          {entry.symbol}
                        </span>
                        <span
                          className={`rounded px-1 py-0.2 text-[9px] font-medium ${typeMeta.badgeClass}`}
                        >
                          {typeMeta.shortLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                        {entry.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-zinc-600">
                        id={entry.rwaId}
                        {entry.rwaRank ? ` · #${entry.rwaRank}` : ""}
                        {entry.hasTokens ? " · tokenized" : ""}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-600 transition group-hover:text-zinc-200" />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="py-4 text-xs text-zinc-500">
              No matching entries returned from CMC RWA Map. Try an exact ticker
              symbol (e.g. AMZN, AAPL, COIN, GOLD).
            </p>
          )}
        </div>
      )}
    </section>
  );
}
