"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ExternalLink, Loader2, Terminal, X } from "lucide-react";
import {
  ASSET_TYPE_META,
  cleanDescriptionSummary,
  formatCompactUsd,
  formatPercent,
  formatPriceUsd,
  formatRatio,
} from "@/lib/format";
import type {
  ApiEvidenceEntry,
  RwaAsset,
  RwaAssetDetailPayload,
} from "@/lib/types";

interface AssetDetailDrawerProps {
  asset: RwaAsset | null;
  onClose: () => void;
  onSelectIssuer: (issuerId: string, name: string) => void;
  onEvidenceReceived: (entries: ApiEvidenceEntry[]) => void;
  onOpenEvidence: () => void;
}

export function AssetDetailDrawer({
  asset,
  onClose,
  onSelectIssuer,
  onEvidenceReceived,
  onOpenEvidence,
}: AssetDetailDrawerProps) {
  const [detailState, setDetailState] = useState<{
    assetId: string;
    payload: RwaAssetDetailPayload | null;
    done: boolean;
  } | null>(null);
  const [chartMetric, setChartMetric] = useState<"price" | "marketCap">(
    "price"
  );

  useEffect(() => {
    if (!asset) return;

    const currentAssetId = asset.id;
    let cancelled = false;

    fetch(`/api/cmc/rwa/${encodeURIComponent(currentAssetId)}`)
      .then((res) => res.json())
      .then((data: RwaAssetDetailPayload) => {
        if (cancelled) return;
        setDetailState({ assetId: currentAssetId, payload: data, done: true });
        if (Array.isArray(data.evidence) && data.evidence.length > 0) {
          onEvidenceReceived(data.evidence);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetailState({ assetId: currentAssetId, payload: null, done: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [asset, onEvidenceReceived]);

  if (!asset) return null;

  const isCurrentAsset = detailState?.assetId === asset.id;
  const loading = !isCurrentAsset || !detailState.done;
  const detail = isCurrentAsset ? detailState.payload : null;

  const displayAsset = detail?.asset ?? asset;
  const tokens =
    detail?.tokens && detail.tokens.length > 0
      ? detail.tokens
      : asset.tokens ?? [];
  const metadata = detail?.metadata ?? null;
  const history = detail?.history ?? [];
  const summaryText = cleanDescriptionSummary(metadata?.description ?? null);
  const typeMeta = ASSET_TYPE_META[displayAsset.assetType];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        aria-label={`${displayAsset.name} details`}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-zinc-800 bg-[#0D1016] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-100">
                {displayAsset.symbol}
              </span>
              <h2 className="text-base font-semibold text-zinc-100">
                {displayAsset.name}
              </h2>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${typeMeta.badgeClass}`}
              >
                {typeMeta.shortLabel}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              CMC rwa_id={displayAsset.rwaId} · Rank #{displayAsset.rank}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close asset details"
            className="cursor-pointer rounded-md border border-zinc-800 bg-[#11141B] p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Metric Strip */}
          <div className="grid grid-cols-2 divide-y divide-zinc-800 overflow-hidden rounded-lg border border-zinc-800 bg-[#11141B] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Avg Price
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                {formatPriceUsd(displayAsset.price)}
              </p>
              <p
                className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                  displayAsset.percentChange24h >= 0
                    ? "text-emerald-400"
                    : "text-red-400"
                }`}
              >
                {formatPercent(displayAsset.percentChange24h)}
              </p>
            </div>
            <div className="p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Market Cap
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompactUsd(displayAsset.marketCap)}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-500">Tokenized USD</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                24h Volume
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompactUsd(displayAsset.volume24h)}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-500">On-chain</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                Vol / MCap
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-amber-400 tabular-nums">
                {formatRatio(displayAsset.liquidityRatio)}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-500">Turnover</p>
            </div>
          </div>

          {/* 14-Day Historical Chart */}
          <div className="rounded-lg border border-zinc-800 bg-[#11141B] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-zinc-300">
                  14-Day Tokenized History
                </h3>
                <p className="font-mono text-[10px] text-zinc-500">
                  /v5/real-world-assets/quotes/historical
                </p>
              </div>
              <div className="inline-flex rounded-md border border-zinc-800 bg-[#0B0D11] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartMetric("price")}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium ${
                    chartMetric === "price"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Price
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("marketCap")}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium ${
                    chartMetric === "marketCap"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  MCap
                </button>
              </div>
            </div>

            <div className="h-44 w-full">
              {loading ? (
                <div className="flex h-full items-center justify-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />
                  Loading historical series...
                </div>
              ) : history.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={history}
                    margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="detailSeriesFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={
                            chartMetric === "price" ? "#3B82F6" : "#D97706"
                          }
                          stopOpacity={0.22}
                        />
                        <stop
                          offset="100%"
                          stopColor={
                            chartMetric === "price" ? "#3B82F6" : "#D97706"
                          }
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#1E232E"
                      strokeDasharray="2 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="#71717A"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#71717A"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      domain={["auto", "auto"]}
                      tickFormatter={(v) =>
                        chartMetric === "price"
                          ? formatPriceUsd(Number(v))
                          : formatCompactUsd(Number(v))
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0B0D11",
                        border: "1px solid #27272A",
                        borderRadius: "6px",
                        fontSize: "11px",
                      }}
                      formatter={(value) =>
                        chartMetric === "price"
                          ? [formatPriceUsd(Number(value)), "Avg Price"]
                          : [formatCompactUsd(Number(value)), "Tokenized MCap"]
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMetric}
                      stroke={chartMetric === "price" ? "#3B82F6" : "#D97706"}
                      strokeWidth={1.75}
                      fill="url(#detailSeriesFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                  No historical quotes returned.
                </div>
              )}
            </div>
          </div>

          {/* Underlying On-Chain Wrapper Tokens */}
          <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#11141B]">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-zinc-300">
                On-Chain Wrapper Tokens
              </h3>
              <span className="font-mono text-[11px] text-zinc-500">
                {tokens.length} tracked
              </span>
            </div>
            {tokens.length > 0 ? (
              <div className="divide-y divide-zinc-800/70">
                {tokens.slice(0, 10).map((tok, i) => (
                  <div
                    key={`${tok.symbol}-${i}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-zinc-100">
                          {tok.symbol}
                        </span>
                        <span className="truncate text-zinc-400">
                          {tok.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {tok.issuerId && tok.issuerName ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectIssuer(tok.issuerId!, tok.issuerName!);
                            }}
                            className="cursor-pointer underline-offset-2 hover:text-zinc-200 hover:underline"
                          >
                            {tok.issuerName}
                          </button>
                        ) : (
                          tok.issuerName || "Independent Issuer"
                        )}
                        {tok.cryptoId ? ` · CMC #${tok.cryptoId}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[11px] tabular-nums">
                      <p className="font-medium text-zinc-200">
                        {tok.marketCap != null
                          ? formatCompactUsd(tok.marketCap)
                          : "—"}
                      </p>
                      <p className="text-zinc-500">
                        {tok.price != null ? formatPriceUsd(tok.price) : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-4 py-3 text-xs text-zinc-500">
                No individual wrapper tokens returned.
              </p>
            )}
          </div>

          {/* Asset Metadata */}
          {metadata && (summaryText || metadata.industry || metadata.website) && (
            <div className="rounded-lg border border-zinc-800 bg-[#11141B] p-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-zinc-300">
                Overview
              </h3>
              {summaryText && (
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-zinc-400">
                  {summaryText}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                {metadata.industry && (
                  <span className="rounded border border-zinc-800 bg-[#0B0D11] px-2 py-0.5 text-zinc-400">
                    {metadata.industry}
                  </span>
                )}
                {metadata.primaryExchange && (
                  <span className="rounded border border-zinc-800 bg-[#0B0D11] px-2 py-0.5 text-zinc-400">
                    {metadata.primaryExchange}
                  </span>
                )}
                {metadata.cik && (
                  <span className="rounded border border-zinc-800 bg-[#0B0D11] px-2 py-0.5 font-mono text-zinc-400">
                    CIK {metadata.cik}
                  </span>
                )}
                {metadata.website && (
                  <a
                    href={metadata.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-200 hover:bg-zinc-800"
                  >
                    Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#0B0D11] px-5 py-3">
          <span className="font-mono text-[11px] text-zinc-500">
            source: {displayAsset.source}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenEvidence();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
          >
            <Terminal className="h-3.5 w-3.5" />
            Inspect API Evidence
          </button>
        </div>
      </aside>
    </div>
  );
}
