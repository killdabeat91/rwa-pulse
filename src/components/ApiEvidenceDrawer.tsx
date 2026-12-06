"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Lock, RefreshCw, Terminal, X } from "lucide-react";
import type { ApiEvidenceEntry } from "@/lib/types";

interface ApiEvidenceDrawerProps {
  open: boolean;
  mode: "live" | "fallback" | "demo";
  evidence: ApiEvidenceEntry[];
  isRefreshing: boolean;
  onClose: () => void;
  onRefreshLive: () => void;
}

export function ApiEvidenceDrawer({
  open,
  mode,
  evidence,
  isRefreshing,
  onClose,
  onRefreshLive,
}: ApiEvidenceDrawerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<"json" | "curl" | null>(null);

  const activeEntry = useMemo(() => {
    if (evidence.length === 0) return null;
    return evidence.find((e) => e.id === selectedId) ?? evidence[0];
  }, [evidence, selectedId]);

  const formattedJson = useMemo(() => {
    if (!activeEntry) return "";
    try {
      return JSON.stringify(activeEntry.responsePreview, null, 2);
    } catch {
      return String(activeEntry.responsePreview);
    }
  }, [activeEntry]);

  if (!open) return null;

  const copyText = async (text: string, type: "json" | "curl") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1600);
    } catch {
      // Ignore clipboard denial
    }
  };

  const buildRedactedCurl = (entry: ApiEvidenceEntry) =>
    `curl -X GET "${entry.endpointUrl}" \\\n  -H "Accept: application/json" \\\n  -H "X-CMC_PRO_API_KEY: $CMC_API_KEY"`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="Live API Evidence"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <aside className="relative z-10 flex h-full w-full max-w-3xl flex-col border-l border-zinc-800 bg-[#0D1016] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#0B0D11] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Terminal className="h-4 w-4 text-zinc-300" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-zinc-100">
                  API Evidence Inspector
                </h2>
                <span className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-[#11141B] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  <Lock className="h-2.5 w-2.5" />
                  key redacted
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Server-side CoinMarketCap Pro API telemetry & live JSON payloads
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshLive}
              disabled={isRefreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Re-fetch Live
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close API Evidence"
              className="cursor-pointer rounded-md border border-zinc-800 bg-[#11141B] p-1.5 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {mode === "demo" && (
          <div className="border-b border-amber-900/60 bg-amber-950/30 px-5 py-2.5 text-xs text-amber-200">
            Preview Mode — Set{" "}
            <code className="font-mono text-amber-100">CMC_API_KEY</code> in{" "}
            <code className="font-mono text-amber-100">.env.local</code> (or
            Vercel Env Vars) to record live CoinMarketCap responses.
          </div>
        )}

        {/* Endpoint Selector Strip */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-800 bg-[#0B0D11] px-5 py-2.5">
          {evidence.map((entry) => {
            const isSelected = activeEntry?.id === entry.id;
            const isOk =
              entry.statusCode >= 200 &&
              entry.statusCode < 300 &&
              entry.mode !== "error";

            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedId(entry.id)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition ${
                  isSelected
                    ? "border-zinc-600 bg-zinc-800 text-zinc-100"
                    : "border-zinc-800/80 bg-[#11141B] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    entry.mode === "demo"
                      ? "bg-amber-500"
                      : isOk
                        ? "bg-emerald-500"
                        : "bg-red-500"
                  }`}
                />
                <span>{entry.label}</span>
                <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                  {entry.statusCode}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Entry Body */}
        {activeEntry ? (
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Endpoint URL */}
            <div className="rounded-lg border border-zinc-800 bg-[#11141B] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-500">
                  Request URL
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(buildRedactedCurl(activeEntry), "curl")
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-800 bg-[#0B0D11] px-2 py-0.5 text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                >
                  {copiedType === "curl" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy cURL
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1.5 flex items-start gap-2 break-all font-mono text-xs">
                <span className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-semibold text-zinc-200">
                  {activeEntry.method}
                </span>
                <span className="text-zinc-300">{activeEntry.endpointUrl}</span>
              </div>
            </div>

            {/* Compact Telemetry Strip */}
            <div className="grid grid-cols-2 divide-y divide-zinc-800 overflow-hidden rounded-lg border border-zinc-800 bg-[#11141B] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="p-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  HTTP Status
                </p>
                <p
                  className={`mt-1 font-mono text-xs font-semibold ${
                    activeEntry.mode === "demo"
                      ? "text-amber-400"
                      : activeEntry.statusCode >= 200 &&
                          activeEntry.statusCode < 300
                        ? "text-emerald-400"
                        : "text-red-400"
                  }`}
                >
                  {activeEntry.statusCode} {activeEntry.statusText}
                </p>
              </div>

              <div className="p-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Latency
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                  {activeEntry.latencyMs} ms
                  {activeEntry.cmcElapsedMs !== null && (
                    <span className="ml-1 font-normal text-zinc-500">
                      (cmc {activeEntry.cmcElapsedMs}ms)
                    </span>
                  )}
                </p>
              </div>

              <div className="p-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Cache / Credits
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-zinc-200 tabular-nums">
                  {activeEntry.cached ? "CACHE" : "LIVE"}
                  {activeEntry.creditCount !== null
                    ? ` · ${activeEntry.creditCount} cr`
                    : ""}
                </p>
              </div>

              <div className="p-3">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Timestamp (UTC)
                </p>
                <p className="mt-1 truncate font-mono text-[11px] text-zinc-300 tabular-nums">
                  {activeEntry.timestamp.replace("T", " ").replace("Z", "")}
                </p>
              </div>
            </div>

            {activeEntry.note && (
              <p className="rounded-md border border-zinc-800 bg-[#11141B] px-3 py-2 text-xs text-zinc-400">
                {activeEntry.note}
              </p>
            )}

            {/* Redacted Headers */}
            <div className="rounded-lg border border-zinc-800 bg-[#11141B] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-500">
                Request Headers (Server-Side)
              </p>
              <div className="mt-1.5 space-y-1 font-mono text-[11px]">
                {Object.entries(activeEntry.headersRedacted).map(([k, v]) => (
                  <div key={k} className="flex flex-wrap gap-2">
                    <span className="text-zinc-500">{k}:</span>
                    <span className="text-zinc-300">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* JSON Payload */}
            <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#080A0F]">
              <div className="flex items-center justify-between border-b border-zinc-800 bg-[#11141B] px-3.5 py-2">
                <span className="font-mono text-[11px] text-zinc-400">
                  Response JSON ({activeEntry.endpointPath})
                </span>
                <button
                  type="button"
                  onClick={() => copyText(formattedJson, "json")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-800 bg-[#0B0D11] px-2 py-0.5 text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                >
                  {copiedType === "json" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy JSON
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-[380px] overflow-auto p-3.5 font-mono text-[11px] leading-relaxed text-zinc-300">
                {formattedJson}
              </pre>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-xs text-zinc-500">
            No API calls recorded yet.
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#0B0D11] px-5 py-2.5 font-mono text-[11px] text-zinc-500">
          <span>Proxy: Next.js Route Handlers · 60s TTL cache</span>
          <span>0 secrets on client</span>
        </div>
      </aside>
    </div>
  );
}
