"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  ExternalLink,
  Loader2,
  Search,
  Terminal,
  X,
} from "lucide-react";
import type { ApiEvidenceEntry, RwaIssuerDetailPayload } from "@/lib/types";

interface IssuerDetailDrawerProps {
  issuerTarget: { issuerId: string; name: string } | null;
  onClose: () => void;
  onSelectRwaById: (
    rwaId: number,
    fallback?: { symbol: string; name: string }
  ) => void;
  onEvidenceReceived: (entries: ApiEvidenceEntry[]) => void;
  onOpenEvidence: () => void;
}

export function IssuerDetailDrawer({
  issuerTarget,
  onClose,
  onSelectRwaById,
  onEvidenceReceived,
  onOpenEvidence,
}: IssuerDetailDrawerProps) {
  const [filter, setFilter] = useState("");
  const [state, setState] = useState<{
    issuerId: string;
    payload: RwaIssuerDetailPayload | null;
    done: boolean;
  } | null>(null);

  useEffect(() => {
    if (!issuerTarget) return;

    const currentId = issuerTarget.issuerId;
    let cancelled = false;

    fetch(`/api/cmc/issuer/${encodeURIComponent(currentId)}`)
      .then((res) => res.json())
      .then((data: RwaIssuerDetailPayload) => {
        if (cancelled) return;
        setState({ issuerId: currentId, payload: data, done: true });
        if (Array.isArray(data.evidence) && data.evidence.length > 0) {
          onEvidenceReceived(data.evidence);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ issuerId: currentId, payload: null, done: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [issuerTarget, onEvidenceReceived]);

  const isCurrent = issuerTarget && state?.issuerId === issuerTarget.issuerId;
  const loading = Boolean(issuerTarget && (!isCurrent || !state?.done));
  const issuer = isCurrent ? state?.payload?.issuer ?? null : null;

  const filteredTokens = useMemo(() => {
    const tokens = issuer?.tokens ?? [];
    const q = filter.trim().toLowerCase();
    if (!q) return tokens;
    return tokens.filter(
      (t) =>
        t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)
    );
  }, [issuer, filter]);

  if (!issuerTarget) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        aria-label={`${issuerTarget.name} issuer roster`}
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-zinc-800 bg-[#0D1016] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-500">
              Tokenized Asset Issuer
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-zinc-100">
              {issuer?.name ?? issuerTarget.name}
            </h2>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              issuer_id={issuerTarget.issuerId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close issuer drawer"
            className="cursor-pointer rounded-md border border-zinc-800 bg-[#11141B] p-1.5 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Bar */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-[#11141B] px-5 py-3 text-xs">
          <div className="font-mono text-zinc-300 tabular-nums">
            <strong className="text-zinc-100">
              {issuer ? issuer.numTokens.toLocaleString("en-US") : "—"}
            </strong>{" "}
            <span className="text-zinc-500">on-chain tokens tracked</span>
          </div>
          {issuer?.website && (
            <a
              href={issuer.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-200 hover:bg-zinc-800"
            >
              Website
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {/* Filter input */}
        <div className="border-b border-zinc-800/80 px-5 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter issuer tokens..."
              className="w-full rounded-md border border-zinc-800 bg-[#0B0D11] py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Token Roster */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
              Fetching issuer roster via /v5/real-world-assets/issuers...
            </div>
          ) : filteredTokens.length > 0 ? (
            <div className="divide-y divide-zinc-800/60">
              {filteredTokens.map((tok, idx) => (
                <button
                  key={`${tok.symbol}-${tok.cryptoId ?? idx}`}
                  type="button"
                  disabled={!tok.rwaId}
                  onClick={() => {
                    if (tok.rwaId) {
                      onClose();
                      onSelectRwaById(tok.rwaId, {
                        symbol: tok.symbol,
                        name: tok.name,
                      });
                    }
                  }}
                  className="group flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-2.5 text-left text-xs transition hover:bg-[#161B25] disabled:cursor-default disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-zinc-800 bg-[#0B0D11] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-100">
                        {tok.symbol}
                      </span>
                      <span className="truncate text-zinc-300 group-hover:text-white">
                        {tok.name}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                      {tok.rwaId ? `rwa_id=${tok.rwaId}` : ""}
                      {tok.cryptoId ? ` · crypto_id=${tok.cryptoId}` : ""}
                    </p>
                  </div>
                  {tok.rwaId && (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600 transition group-hover:text-zinc-200" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-zinc-500">
              No tokens matched your filter.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-[#0B0D11] px-5 py-3">
          <span className="font-mono text-[11px] text-zinc-500">
            /v5/real-world-assets/issuers
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenEvidence();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white"
          >
            <Terminal className="h-3.5 w-3.5" />
            API Evidence
          </button>
        </div>
      </aside>
    </div>
  );
}
