# RWA Pulse

Real-time market monitor and cross-issuer spread scanner for tokenized Real-World Assets (RWAs), built on the **CoinMarketCap Pro API v5 Real-World Assets** suite and Global Metrics API.

- **Live Demo:** [https://rwa-pulse-eosin.vercel.app/](https://rwa-pulse-eosin.vercel.app/)
- **Track:** Real World Assets (CoinMarketCap API Hackathon Round 2)

![RWA Pulse Dashboard](docs/dashboard.png)

## Features

- **Market KPIs & Global Crypto Benchmark:** Tracks total tokenized RWA market cap, share of global crypto market cap, 24h volume, average turnover, top 24h gainer, and highest liquidity ratio (`24h Vol / MCap`).
- **Top 10 Market Cap vs 24h Volume Chart:** Interactive Recharts bar chart with Dual Axis / Shared Axis toggle and per-asset tooltips.
- **Market Share & Issuers Breakdown:** Donut view comparing Top 5 RWA assets vs Others, switchable to Asset Classes and the live RWA Issuers leaderboard.
- **Cross-Issuer Wrapper Spread Radar:** Batches `/v5/real-world-assets/quotes/latest` to surface live pricing spreads (in `bps` and `%`) across tokenized wrappers issued by Paxos, Tether, Ondo, Backed, bStocks, Robinhood, and Republic. Non-1:1 unit denominations (such as 1-gram gold tokens vs 1-oz gold) are filtered out automatically.
- **14D Two-Asset Comparison:** Indexed 14-day percentage return overlay for any two RWAs using a single batched `/v5/real-world-assets/quotes/historical` call.
- **7,800+ RWA Universe Lookup (0 credits):** Resolves any ticker across CoinMarketCap's full RWA map via `/v5/real-world-assets/map`.
- **Interactive Asset & Issuer Drawers:** Click any asset row for 14-day price/MCap charts, metadata, and individual on-chain wrapper metrics; click any issuer to inspect their full token roster via `/v5/real-world-assets/issuers`.
- **Screener, Watchlist & CSV Export:** Search, sort by any numeric column, pin favorites (`localStorage`), filter by Watchlist / High Liquidity / Top Gainers / Asset Class, and export filtered views to CSV.
- **Live API Evidence Inspector:** Displays every server-side CoinMarketCap endpoint URL, HTTP status, round-trip latency, credit cost, redacted headers, copyable cURL, and formatted JSON payload.

![Live API Evidence Inspector](docs/api-evidence.png)

## Architecture & Security

- All CoinMarketCap requests execute strictly inside Next.js App Router Route Handlers (`src/app/api/cmc/.../route.ts`) using `process.env.CMC_API_KEY` via the `X-CMC_PRO_API_KEY` header. No API key is ever sent to the browser.
- Responses are cached in-memory on the server with a 60-second TTL (`src/lib/cache.ts`) to stay well within rate limits while supporting on-demand bypass via `?refresh=1`.
- Endpoint paths are centralized in `CMC_CONFIG` (`src/lib/cmc.ts`). If an API key lacks v5 RWA access, the server falls back automatically to `/v1/cryptocurrency/category` or `/v1/cryptocurrency/listings/latest`.

```text
Client UI
 ├─ GET /api/cmc/rwa          -> 60s cache -> /v5/real-world-assets/assets/list
 │                                         -> /v5/real-world-assets/quotes/latest (batch spreads)
 │                                         -> /v5/real-world-assets/quotes/historical (batch 24h/7d deltas)
 │                                         -> /v5/real-world-assets/issuers/list
 │                                         -> /v1/global-metrics/quotes/latest
 ├─ GET /api/cmc/rwa/[id]     -> 60s cache -> /v5/real-world-assets/quotes/latest + /info + /quotes/historical
 ├─ GET /api/cmc/issuer/[id]  -> 60s cache -> /v5/real-world-assets/issuers
 ├─ GET /api/cmc/compare      -> 60s cache -> /v5/real-world-assets/quotes/historical (2-asset batch)
 ├─ GET /api/cmc/map          -> 5m cache  -> /v5/real-world-assets/map (0 credits)
 └─ GET /api/cmc/global       -> 60s cache -> /v1/global-metrics/quotes/latest
```

## CoinMarketCap API Endpoints Used

| # | Endpoint | Usage | Notes |
|---|---|---|---|
| 1 | `GET /v5/real-world-assets/assets/list` | Primary RWA screener, KPIs, charts | 1 credit / 250 assets (`limit=150`) |
| 2 | `GET /v5/real-world-assets/quotes/latest` | Batch Cross-Issuer Spread Radar & wrapper breakdown | 1 credit batched |
| 3 | `GET /v5/real-world-assets/quotes/historical` | Live 24h/7d % changes, 14D detail chart, 2-asset compare | Daily interval |
| 4 | `GET /v5/real-world-assets/issuers/list` | Top RWA Issuers leaderboard | Clickable directory |
| 5 | `GET /v5/real-world-assets/issuers` | Per-issuer on-chain token roster | Loaded in Issuer Drawer |
| 6 | `GET /v5/real-world-assets/info` | Asset description, sector, primary exchange, CIK, website | Loaded in Asset Drawer |
| 7 | `GET /v5/real-world-assets/map` | Universal ticker lookup across 7,800+ RWAs | 0 credits (`elapsed: ~3ms`) |
| 8 | `GET /v1/global-metrics/quotes/latest` | Global crypto market cap & 24h volume | Benchmarks RWA market share |

## Sample Response (`/v5/real-world-assets/assets/list`)

```json
{
  "status": {
    "timestamp": "2026-12-06T08:34:25.436Z",
    "error_code": "0",
    "error_message": "",
    "elapsed": 14,
    "credit_count": 1
  },
  "data": {
    "total_size": 7942,
    "has_more": true,
    "rwa_assets": [
      {
        "rwa_id": 1,
        "name": "Gold",
        "symbol": "GOLD",
        "slug": "gold",
        "asset_type": "commodity",
        "rwa_rank": 1,
        "has_tokens": true,
        "average_tokenized_price": 3750.2066870344174,
        "tokenized_market_cap": 4591190358.477003,
        "tokenized_volume_24h": 308873020.04577065,
        "last_updated": "2026-12-06T08:34:12.000Z",
        "quotes": [
          {
            "symbol": "USD",
            "crypto_id": 2781,
            "average_tokenized_price": 3750.2066870344174,
            "tokenized_market_cap": 4591190358.477003,
            "tokenized_volume_24h": 308873020.04577065,
            "last_updated": "2026-12-06T08:33:05.000Z"
          }
        ]
      }
    ]
  }
}
```

## Local Setup

```bash
npm install
cp .env.example .env.local
```

Add your CoinMarketCap Pro API key to `.env.local`:

```env
CMC_API_KEY=your_api_key_here
```

Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For Vercel deployments, add `CMC_API_KEY` under **Project Settings -> Environment Variables**.

## CMC API Feedback

### What worked well
- **Canonical RWA grouping:** Separating the underlying asset (`rwa_id`) from individual on-chain wrappers (`XAUt`, `PAXG`, `XAUM`) while exposing per-token `price`, `market_cap`, `volume_24h`, and `issuer_name` in `/quotes/latest` makes cross-issuer analysis straightforward.
- **Batching and latency:** Server-side `elapsed` times were consistently `3ms-25ms`. Supporting comma-separated `rwa_id` lists on `/quotes/latest` and `/quotes/historical`, plus `0`-credit lookups on `/map`, keeps credit usage very low.
- **Consistent status envelope:** `status.elapsed`, `status.credit_count`, and `status.timestamp` across both v1 and v5 made request telemetry easy to instrument.

### What could be improved
- **Missing 24h / 7d percentage changes on `/assets/list`:** `/v5/real-world-assets/assets/list` returns price, tokenized market cap, and 24h volume, but omits `percent_change_24h` and `percent_change_7d`. We currently issue a second batched `/quotes/historical` request to compute those deltas.
- **Sorting and filtering on `/assets/list`:** Default `rwa_rank` sorts by traditional underlying asset rank, so pages include entries with `$0` tokenized market cap. Adding `has_tokens=true` and `sort=tokenized_market_cap` query parameters would simplify screener pagination.
- **Asset-type coverage:** In live testing, `commodity` and `stock` had active tokenized liquidity, while `government_security`, `currency`, and `real_estate` returned `total_size: 0`. Indexing tokenized Treasury products (`BUIDL`, `USYC`, `USDY`, `OUSG`) under `government_security` would round out the taxonomy.
- **Wrapper unit multiplier metadata & info summary:** `tokens[]` in `/quotes/latest` mixes 1-gram gold tokens (`CGO` at ~$121) alongside 1-oz wrappers (`XAUt`/`PAXG` at ~$3,750) without a `denomination_ratio` field, requiring heuristic outlier filtering. Also, `/info` returns an 8KB+ Markdown FAQ in `about.description` without a short summary field, and v5 returns `error_code` as string `"0"` whereas v1 returns integer `0`.
- **Startup-tier access to `/market-pairs/list`:** 7 of 8 v5 RWA endpoints returned `200 OK` on the Startup tier, while `/v5/real-world-assets/market-pairs/list` returned `403 Forbidden`. Allowing limited market-pair access on Startup would enable venue-level liquidity breakdown.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Lucide React
