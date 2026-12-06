import type { RwaAssetType } from "./types";

export function formatCompactUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function formatPriceUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value === 0) return "$0.00";
  if (value >= 1000) {
    return `$${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (value >= 1) {
    return `$${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (value >= 0.01) {
    return `$${value.toFixed(4)}`;
  }
  return `$${value.toFixed(6)}`;
}

export function formatPercent(
  value: number | null | undefined,
  includeSign = true
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const sign = includeSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatRatio(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value >= 100) return `${value.toFixed(0)}%`;
  if (value >= 10) return `${value.toFixed(1)}%`;
  return `${value.toFixed(2)}%`;
}

export function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  } catch {
    return iso;
  }
}

/**
 * Strip markdown headings/links from verbose CMC FAQ-style descriptions
 * to produce clean readable paragraphs.
 */
export function cleanDescriptionSummary(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^#{1,6}\s+.*$/gm, "")
    .replace(/\[([^\]]+)\]\s*\([^)]+\)/g, "$1")
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 40);

  if (cleaned.length === 0) return raw.slice(0, 420);
  return cleaned.slice(0, 2).join("\n\n");
}

export const ASSET_TYPE_META: Record<
  RwaAssetType,
  { label: string; shortLabel: string; badgeClass: string; color: string }
> = {
  government_security: {
    label: "Treasuries",
    shortLabel: "Treasury",
    badgeClass: "bg-zinc-800/80 text-zinc-300 border border-zinc-700/70",
    color: "#3B82F6",
  },
  commodity: {
    label: "Commodities",
    shortLabel: "Commodity",
    badgeClass: "bg-amber-950/60 text-amber-300/90 border border-amber-800/50",
    color: "#D97706",
  },
  stock: {
    label: "Equities",
    shortLabel: "Equity",
    badgeClass: "bg-zinc-800/90 text-zinc-300 border border-zinc-700/70",
    color: "#3B82F6",
  },
  etf: {
    label: "ETFs & Funds",
    shortLabel: "ETF",
    badgeClass: "bg-zinc-800/80 text-zinc-300 border border-zinc-700/70",
    color: "#6366F1",
  },
  currency: {
    label: "Currencies",
    shortLabel: "FX",
    badgeClass: "bg-zinc-800/80 text-zinc-300 border border-zinc-700/70",
    color: "#0D9488",
  },
  real_estate: {
    label: "Real Estate",
    shortLabel: "Real Estate",
    badgeClass: "bg-zinc-800/80 text-zinc-300 border border-zinc-700/70",
    color: "#64748B",
  },
  other: {
    label: "Other RWA",
    shortLabel: "RWA",
    badgeClass: "bg-zinc-800/80 text-zinc-400 border border-zinc-700/70",
    color: "#52525B",
  },
};

// Restrained institutional tonal ramp (no candy rainbow)
export const CHART_COLORS = [
  "#D97706", // Gold / #1 asset (warm institutional amber)
  "#3B82F6", // Institutional cobalt
  "#60A5FA", // Soft blue
  "#94A3B8", // Cool steel
  "#64748B", // Slate
  "#334155", // Deep slate (Others)
];
