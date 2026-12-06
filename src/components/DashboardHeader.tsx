"use client";

import { RefreshCw, Terminal } from "lucide-react";
import { formatCompactUsd, formatPercent, formatTimestamp } from "@/lib/format";
import type { ApiEvidenceEntry, GlobalMetrics } from "@/lib/types";

interface DashboardHeaderProps {
  mode: "live" | "fallback" | "demo";
  activeEndpoint: string;
  fetchedAt: string | null;
  cached: boolean;
  cacheAgeSeconds: number;
  isRefreshing: boolean;
  globalMetrics: GlobalMetrics | null;
  rwaShareOfGlobalCrypto: number | null;
  evidence: ApiEvidenceEntry[];
  onRefresh: () => void;
  onOpenEvidence: () => void;
}

export function DashboardHeader({
  mode,
  activeEndpoint,
  fetchedAt,
  cached,
  cacheAgeSeconds,
  isRefreshing,
  globalMetrics,
  rwaShareOfGlobalCrypto,
  evidence,
  onRefresh,
  onOpenEvidence,
}: DashboardHeaderProps) {
  const okCount = evidence.filter(
    (e) => e.statusCode >= 200 && e.statusCode < 300 && e.mode !== "error"
  ).length;

  const statusMeta =
    mode === "live"
      ? { dot: "bg-emerald-500", text: "Live CMC API" }
      : mode === "fallback"
        ? { dot: "bg-blue-400", text: "Live CMC (v1 Fallback)" }
        : { dot: "bg-amber-500", text: "Preview Mode" };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-[#0B0D11]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Wordmark + Status */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 font-mono text-xs font-bold tracking-tight text-zinc-100">
              RP
            </span>
            <div className="flex items-baseline gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
                RWA Pulse
              </h1>
              <span className="hidden text-xs text-zinc-500 sm:inline">
                Real-World Assets Monitor
              </span>
            </div>
          </div>

          <span className="hidden h-4 w-px bg-zinc-800 sm:inline-block" />

          <div
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#11141B] px-2.5 py-1 text-[11px] font-medium text-zinc-300"
            title={`Endpoint: ${activeEndpoint}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            <span>{statusMeta.text}</span>
          </div>
        </div>

        {/* Right: Global Crypto Context + Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {globalMetrics && (
            <div className="hidden items-center gap-2.5 border-r border-zinc-800 pr-3 font-mono text-[11px] text-zinc-400 tabular-nums lg:flex">
              <span>
                Crypto MCap{" "}
                <strong className="font-medium text-zinc-200">
                  {formatCompactUsd(globalMetrics.totalMarketCapUsd)}
                </strong>
                {globalMetrics.marketCapChange24h !== null && (
                  <span
                    className={`ml-1 ${
                      globalMetrics.marketCapChange24h >= 0
                        ? "text-emerald-400"
                        : "text-red-400"
                    }`}
                  >
                    {formatPercent(globalMetrics.marketCapChange24h)}
                  </span>
                )}
              </span>
              {rwaShareOfGlobalCrypto !== null && (
                <>
                  <span className="text-zinc-700">/</span>
                  <span>
                    RWA Share{" "}
                    <strong className="font-medium text-zinc-100">
                      {rwaShareOfGlobalCrypto.toFixed(2)}%
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}

          <span className="hidden font-mono text-[11px] text-zinc-500 tabular-nums md:inline">
            {fetchedAt ? formatTimestamp(fetchedAt) : "—"}
            {cached ? ` · cache ${cacheAgeSeconds}s` : ""}
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-[#11141B] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-zinc-400 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={onOpenEvidence}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>View API Evidence</span>
            <span className="ml-0.5 rounded bg-zinc-900/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-800 tabular-nums">
              {okCount}/{evidence.length}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
