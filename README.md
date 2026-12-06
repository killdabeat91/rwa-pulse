# RWA Pulse — Real-World Assets Analytics Terminal

> **CoinMarketCap API Hackathon Round 2** · Track: **Real World Assets (RWA)**

**RWA Pulse** is an institutional dark-mode financial dashboard for tracking, screening, and benchmarking tokenized **Real-World Assets** (tokenized U.S. Treasuries, gold & commodities, equities, ETFs, currencies, and real estate) powered by the **CoinMarketCap Pro API v5 Real-World Assets** suite and Global Metrics API.

---

## Key Features

- **4 Executive KPI Cards:**
  1. **Total RWA Market Cap (USD)** — with real-time **% Share of Global Crypto Market Cap** benchmarked against CMC Global Metrics.
  2. **Total 24h Trading Volume (USD)** — with aggregate `Vol / MCap` turnover ratio.
  3. **Top 24h Gainer** — highest-performing RWA asset over 24 hours (clickable to inspect).
  4. **Highest Liquidity Ratio** — identifies the most actively traded RWA asset by `24h Volume / Market Cap`.
- **Interactive Recharts Analytics:**
  - **Bar Chart:** Top 10 RWA Assets — Market Cap vs 24h Volume (with **Dual Axis / Shared Axis** toggle for clear comparison).
  - **Donut & Issuers Breakdown:** Market share of **Top 5 RWA Assets vs Others**, switchable to **By Asset Class** (`government_security`, `commodity`, `stock`, `etf`, `currency`, `real_estate`) and **Top RWA Issuers** (`/v5/real-world-assets/issuers/list`).
- **Real-World Assets Screener Table:**
  - Columns: Rank, Asset Name & Symbol, Price (USD), 24h Change (%), 7d Change (%), Market Cap, 24h Volume, Vol/MCap Ratio.
  - Instant search, ascending/descending sorting on every numeric column, quick filter pills (**All**, **Top Gainers**, **High Liquidity**, **Treasuries**, **Commodities**, **Equities**, **ETFs & Funds**), and one-click **CSV Export**.
- **Asset Deep-Dive Slide-Over Drawer:**
  - Click any row or chart bar to inspect **14-day tokenized price/market cap history**, **asset metadata**, and **underlying on-chain wrapper tokens & issuers** (e.g., `XAUt` by Tether & `PAXG` by Paxos under Gold).
- **Cross-Issuer Wrapper Spread Radar (Actionable RWA Alpha):**
  - Batches `/v5/real-world-assets/quotes/latest` across multi-issuer RWAs (`GOLD`, `NVDA`, `GOOGL`, `TSLA`, `LLY`, `JNJ`...) to surface live **cross-issuer pricing spreads in bps & %** (e.g., `XAUt` vs `PAXG` vs `XAUM` on Gold, or `NVDAB` vs `NVDAon` on Nvidia), visual dispersion tracks, and dominant issuer share — while automatically filtering non-1:1 denomination outliers (such as 1-gram gold `CGO`).
- **Compare 2 Assets (14D Indexed % Return) & Zero-Credit 7,800+ RWA Map Lookup:**
  - Compare any two RWAs over 14 days normalized to Day 1 (`0%`) using batched `/v5/real-world-assets/quotes/historical`, or resolve any ticker across all 7,811+ tracked RWAs using the zero-credit `/v5/real-world-assets/map` endpoint.
- **Interactive Issuer Roster Drawer:**
  - Click any issuer in the **Issuers** leaderboard, **Spread Radar**, or **Asset Deep-Dive Drawer** to inspect their live on-chain token roster via `/v5/real-world-assets/issuers` and navigate seamlessly between issuers and underlying RWAs.
- **Personal Watchlist (`⭐`) & CSV Export:**
  - Pin favorite RWAs locally (`localStorage`) and filter directly inside the sortable Screener Table.
- **Live API Evidence Drawer (Verifiable API Proof):**
  - Click **"View API Evidence"** in the header to inspect the exact CoinMarketCap Pro API URLs called server-side, HTTP Status (`200 OK`), round-trip latency (`ms`), CMC credit count, cache state, redacted headers (`X-CMC_PRO_API_KEY` hidden), copyable cURL command, and formatted live JSON preview.

---

## Security & Architecture

- **Zero Client-Side Secret Exposure:** `CMC_API_KEY` is read strictly inside Next.js App Router Route Handlers (`src/app/api/cmc/.../route.ts`) and sent server-to-server via the `X-CMC_PRO_API_KEY` header.
- **60-Second Server-Side In-Memory TTL Cache:** Prevents rate-limit exhaustion during demos and judging while supporting explicit live re-fetches via `?refresh=1`.
- **Resilient Endpoint Configuration & Graceful Fallback:** All CMC endpoint paths live in `CMC_CONFIG` (`src/lib/cmc.ts`) and can be overridden via environment variables. If a lower API tier returns `403` on `/v5/real-world-assets/assets/list`, the server automatically falls back to `/v1/cryptocurrency/category` (RWA category) or `/v1/cryptocurrency/listings/latest` filtered to RWA tags/tokens — recording every attempt transparently in the API Evidence Drawer.

```text
Browser UI (Next.js App Router Client)
   │
   ├── GET /api/cmc/rwa             ──▶ 60s TTL Cache ──▶ CoinMarketCap Pro API
   │                                                       ├─ GET /v5/real-world-assets/assets/list
   │                                                       ├─ GET /v5/real-world-assets/issuers/list
   │                                                       └─ GET /v1/global-metrics/quotes/latest
   │
   ├── GET /api/cmc/rwa/[id]        ──▶ 60s TTL Cache ──▶ CoinMarketCap Pro API
   │                                                       ├─ GET /v5/real-world-assets/quotes/latest
   │                                                       ├─ GET /v5/real-world-assets/info
   │                                                       └─ GET /v5/real-world-assets/quotes/historical
   │
   └── GET /api/cmc/global          ──▶ 60s TTL Cache ──▶ GET /v1/global-metrics/quotes/latest
```

---

## CoinMarketCap Pro API Endpoints Integrated

| # | Endpoint Path | Purpose in RWA Pulse | Plan / Notes |
|---|---|---|---|
| 1 | `GET /v5/real-world-assets/assets/list` | Primary RWA screener, KPIs, Top 10 Bar Chart, Top 5 Donut Chart | 1 credit per 250 assets (`limit=150`) |
| 2 | `GET /v5/real-world-assets/quotes/latest` | Batch **Cross-Issuer Wrapper Spread Radar** + per-asset wrapper tokens (`price`, `market_cap`, `issuer_name`) | 1 credit batched |
| 3 | `GET /v5/real-world-assets/quotes/historical` | Batch live 24h & 7d `%` deltas, 14D asset history, and **Compare 2 Assets (14D)** chart | Daily interval time series |
| 4 | `GET /v5/real-world-assets/issuers/list` | Top RWA Token Issuers leaderboard & wrapper counts | Powers clickable Issuers panel |
| 5 | `GET /v5/real-world-assets/issuers` | Full on-chain token roster for any selected issuer | Interactive Issuer Detail Drawer |
| 6 | `GET /v5/real-world-assets/info` | Static RWA metadata (description, sector, exchange, CIK, website) | Asset Deep-Dive Drawer |
| 7 | `GET /v5/real-world-assets/map` | Universal ticker resolver across all 7,811+ tracked RWAs | **0 credits** (`elapsed: 3ms`) |
| 8 | `GET /v1/global-metrics/quotes/latest` | Global crypto market cap & 24h volume benchmark | Computes **RWA Share of Global Crypto (%)** |
| — | `GET /v1/cryptocurrency/category` & `/listings/latest` | Automatic fallback chain if a restricted API key lacks v5 RWA access | Transparently logged in API Evidence |

---

## Sample Real JSON Response (`/v5/real-world-assets/assets/list`)

Captured directly from `GET https://pro-api.coinmarketcap.com/v5/real-world-assets/assets/list?start=1&limit=25&convert=USD`:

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

---

## Getting Started (Local Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your free CoinMarketCap Pro API key from [coinmarketcap.com/api](https://coinmarketcap.com/api):

```bash
cp .env.example .env.local
```

```env
CMC_API_KEY=your_real_cmc_api_key_here
```

> **Note:** `.env.local` is listed in `.gitignore` and will never be committed to Git. If `CMC_API_KEY` is left unset, the UI starts in a clearly labeled **Preview Mode** so you can inspect the layout immediately before adding your key.

### 3. Run the App
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), click **"View API Evidence"** in the top right to verify live `200 OK` CoinMarketCap Pro API telemetry.

### 4. Deploy to Vercel
1. Push this repository to GitHub (double-check `.env.local` is NOT tracked).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add `CMC_API_KEY` in **Project Settings → Environment Variables**.
4. Click **Deploy**.

---

## CMC API Feedback

Building **RWA Pulse** end-to-end against live CoinMarketCap Pro API v5 Real-World Assets endpoints (`HTTP 200 OK` across all 6 endpoints) gave us concrete engineering observations:

### What Worked Well
1. **Unified Asset vs Wrapper Token Attribution:** Grouping multiple on-chain wrappers (`XAUt`, `PAXG`, `XAUM`) under a single canonical `rwa_id` in `/v5/real-world-assets/assets/list` while exposing per-token `price`, `market_cap`, `volume_24h`, and `issuer_name` inside `/v5/real-world-assets/quotes/latest` solves one of the hardest normalization challenges in RWA analytics.
2. **Efficient Batch Queries & Credit Economics:** Both `/assets/list` (`limit=150` = **1 credit**) and batched `/quotes/historical` (passing 40 comma-separated `rwa_id`s in a single call = **1 credit**) made it fast and economical to power an entire screener dashboard with sub-second response times (`elapsed: 4–25ms` server-side).
3. **Consistent Telemetry Envelope:** Every endpoint consistently exposes `status.elapsed`, `status.credit_count`, and `status.timestamp`, making our **Live API Evidence Inspector** reliable and verifiable.

### What Could Be Improved
1. **Include `percent_change_24h` & `percent_change_7d` directly on `/v5/real-world-assets/assets/list`:** Currently `/assets/list` returns `average_tokenized_price`, `tokenized_market_cap`, and `tokenized_volume_24h`, but omits `percent_change_24h` and `percent_change_7d`. We worked around this by issuing a second batched `/v5/real-world-assets/quotes/historical` call to compute 24h and 7d deltas — adding those fields natively to `/assets/list` would halve dashboard request latency.
2. **Add `sort=tokenized_market_cap` and `has_tokens=true` filters on `/assets/list`:** Default `rwa_rank` sorts by traditional underlying asset rank, so pages include untokenized entries with `$0` tokenized market cap (e.g., among the top 250 `etf` entries, almost none had active tokenized market cap yet). Server-side `has_tokens=true` + `sort=tokenized_market_cap` would make screener pagination dramatically cleaner.
3. **Expand Coverage for `government_security`, `currency`, and `real_estate` `asset_type` filters:** In live testing, `commodity` (`total_size: 4`, led by Gold at `$4.59B`) and `stock` (123+ active tokenized equities) are richly populated, whereas `government_security`, `currency`, and `real_estate` returned `total_size: 0`. Indexing tokenized T-bills/money-market funds (`BUIDL`, `USYC`, `USDY`, `OUSG`, `BENJI`) under `government_security` would make the v5 RWA taxonomy complete.
4. **Structured Short Summary on `/v5/real-world-assets/info` & Unit Denomination Metadata on `tokens[]`:** `about.description` returns a multi-section Markdown FAQ (8KB+), and `tokens[]` inside `/quotes/latest` mixes 1-gram gold wrappers (`CGO` at \$121) alongside 1-troy-oz wrappers (`XAUt`/`PAXG` at \$3,750) without a `unit_multiplier` field — adding a `denomination_ratio` field would make cross-issuer arbitrage calculations exact without heuristic outlier filtering.
5. **Startup-Tier Access to `/v5/real-world-assets/market-pairs/list`:** While 7/8 v5 RWA endpoints returned `200 OK` on the hackathon Startup plan, `/market-pairs/list` returned `403 Forbidden`. Enabling limited CEX/DEX pair depth on Startup tier would unlock full venue-level RWA liquidity routing.

---

## Tech Stack
- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 (Institutional Dark Mode)
- **Charts:** Recharts (`BarChart`, `PieChart`, `AreaChart`)
- **Icons:** Lucide React
- **Data:** CoinMarketCap Pro API (`/v5/real-world-assets/*` & `/v1/global-metrics/*`)
