"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { ApiEvidenceDrawer } from "./ApiEvidenceDrawer";
import { AssetDetailDrawer } from "./AssetDetailDrawer";
import { DashboardHeader } from "./DashboardHeader";
import { IssuerDetailDrawer } from "./IssuerDetailDrawer";
import { KpiCards } from "./KpiCards";
import { RwaAlphaLab } from "./RwaAlphaLab";
import { RwaCharts } from "./RwaCharts";
import { RwaScreenerTable } from "./RwaScreenerTable";
import type {
  ApiEvidenceEntry,
  RwaAsset,
  RwaDashboardPayload,
} from "@/lib/types";

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-[1360px] space-y-4 px-4 py-5 sm:px-6">
      <div className="h-24 animate-pulse rounded-lg border border-zinc-800/80 bg-[#11141B]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-[340px] animate-pulse rounded-lg border border-zinc-800/80 bg-[#11141B] lg:col-span-7" />
        <div className="h-[340px] animate-pulse rounded-lg border border-zinc-800/80 bg-[#11141B] lg:col-span-5" />
      </div>
      <div className="h-[260px] animate-pulse rounded-lg border border-zinc-800/80 bg-[#11141B]" />
      <div className="h-[420px] animate-pulse rounded-lg border border-zinc-800/80 bg-[#11141B]" />
    </div>
  );
}

export function RwaPulseDashboard() {
  const [data, setData] = useState<RwaDashboardPayload | null>(null);
  const [evidenceLog, setEvidenceLog] = useState<ApiEvidenceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<RwaAsset | null>(null);
  const [selectedIssuer, setSelectedIssuer] = useState<{
    issuerId: string;
    name: string;
  } | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const fetchDashboardPayload = useCallback(async (bypassCache: boolean) => {
    const url = bypassCache
      ? "/api/cmc/rwa?limit=150&refresh=1"
      : "/api/cmc/rwa?limit=150";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`API route returned HTTP ${res.status}`);
    }
    return (await res.json()) as RwaDashboardPayload;
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const payload = await fetchDashboardPayload(true);
      setData(payload);
      setEvidenceLog(payload.evidence);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load RWA Pulse data from server route."
      );
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [fetchDashboardPayload]);

  useEffect(() => {
    let cancelled = false;
    fetchDashboardPayload(false)
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setEvidenceLog(payload.evidence);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load RWA Pulse data from server route."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchDashboardPayload]);

  const handleAppendEvidence = useCallback((entries: ApiEvidenceEntry[]) => {
    setEvidenceLog((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const fresh = entries.filter((e) => !existingIds.has(e.id));
      return [...prev, ...fresh].slice(-16);
    });
  }, []);

  const handleSelectAssetById = useCallback(
    (
      rwaId: number,
      fallback?: {
        symbol: string;
        name: string;
        assetType?: RwaAsset["assetType"];
      }
    ) => {
      const existing = data?.assets.find((a) => a.rwaId === rwaId);
      if (existing) {
        setSelectedAsset(existing);
        return;
      }
      setSelectedAsset({
        id: String(rwaId),
        rwaId,
        rank: 0,
        name: fallback?.name ?? `RWA #${rwaId}`,
        symbol: fallback?.symbol ?? `RWA`,
        slug: String(rwaId),
        assetType: fallback?.assetType ?? "other",
        price: 0,
        marketCap: 0,
        volume24h: 0,
        percentChange1h: null,
        percentChange24h: 0,
        percentChange7d: null,
        liquidityRatio: 0,
        hasTokens: true,
        lastUpdated: new Date().toISOString(),
        source: "cmc-v5-rwa",
      });
    },
    [data]
  );

  const handleSelectIssuer = useCallback((issuerId: string, name: string) => {
    setSelectedIssuer({ issuerId, name });
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader
        mode={data?.mode ?? "demo"}
        activeEndpoint={
          data?.activeEndpoint ?? "/v5/real-world-assets/assets/list"
        }
        fetchedAt={data?.fetchedAt ?? null}
        cached={data?.cached ?? false}
        cacheAgeSeconds={data?.cacheAgeSeconds ?? 0}
        isRefreshing={isRefreshing || loading}
        globalMetrics={data?.globalMetrics ?? null}
        rwaShareOfGlobalCrypto={data?.kpis.rwaShareOfGlobalCrypto ?? null}
        evidence={evidenceLog}
        onRefresh={handleRefresh}
        onOpenEvidence={() => setEvidenceOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-4 px-4 py-5 sm:px-6">
        {data?.mode === "demo" && !bannerDismissed && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-900/60 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200">
            <span>
              Preview Mode — Configure{" "}
              <code className="font-mono text-amber-100">CMC_API_KEY</code> in{" "}
              <code className="font-mono text-amber-100">.env.local</code> to
              stream live CoinMarketCap v5 data.
            </span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss notice"
              className="cursor-pointer text-amber-400/70 hover:text-amber-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between gap-4 rounded-lg border border-red-900/70 bg-red-950/30 px-4 py-3 text-xs text-red-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="cursor-pointer rounded border border-red-800 bg-red-950 px-2.5 py-1 font-medium text-red-100 hover:bg-red-900"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !data ? (
          <DashboardSkeleton />
        ) : data ? (
          <>
            <KpiCards
              kpis={data.kpis}
              globalMetrics={data.globalMetrics}
              onSelectAsset={setSelectedAsset}
            />

            <RwaCharts
              assets={data.assets}
              issuers={data.issuers}
              onSelectAsset={setSelectedAsset}
              onSelectIssuer={handleSelectIssuer}
            />

            <RwaAlphaLab
              assets={data.assets}
              spreads={data.spreads}
              onSelectAssetById={handleSelectAssetById}
              onSelectIssuer={handleSelectIssuer}
              onEvidenceReceived={handleAppendEvidence}
            />

            <RwaScreenerTable
              assets={data.assets}
              onSelectAsset={setSelectedAsset}
            />
          </>
        ) : null}
      </main>

      <footer className="mt-8 border-t border-zinc-800/80 bg-[#0B0D11]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[11px] text-zinc-500 sm:px-6">
          <span>
            RWA Pulse · 8 Live CoinMarketCap Pro API Endpoints (v5 Real-World
            Assets + v1 Global Metrics)
          </span>
          <div className="flex items-center gap-3 font-mono">
            <span>Server-side proxy · 60s TTL</span>
            <button
              type="button"
              onClick={() => setEvidenceOpen(true)}
              className="cursor-pointer text-zinc-300 underline-offset-4 hover:text-white hover:underline"
            >
              API Evidence
            </button>
          </div>
        </div>
      </footer>

      <AssetDetailDrawer
        asset={selectedAsset}
        onClose={() => setSelectedAsset(null)}
        onSelectIssuer={handleSelectIssuer}
        onEvidenceReceived={handleAppendEvidence}
        onOpenEvidence={() => setEvidenceOpen(true)}
      />

      <IssuerDetailDrawer
        issuerTarget={selectedIssuer}
        onClose={() => setSelectedIssuer(null)}
        onSelectRwaById={handleSelectAssetById}
        onEvidenceReceived={handleAppendEvidence}
        onOpenEvidence={() => setEvidenceOpen(true)}
      />

      <ApiEvidenceDrawer
        open={evidenceOpen}
        mode={data?.mode ?? "demo"}
        evidence={evidenceLog}
        isRefreshing={isRefreshing}
        onClose={() => setEvidenceOpen(false)}
        onRefreshLive={handleRefresh}
      />
    </div>
  );
}
