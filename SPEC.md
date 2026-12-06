# Project Specification: RWA Pulse (CMC API Hackathon Round 2)

## 1. Overview
Build a clean, dark-mode financial dashboard called **RWA Pulse** using Next.js (App Router), TypeScript, Tailwind CSS, `lucide-react`, and `recharts`.
The app tracks and analyzes Real World Assets (RWAs — tokenized treasuries, gold, equities, funds) using live data from the **CoinMarketCap (CMC) Pro API**.

## 2. Security & Architecture Rules (CRITICAL)
- **NEVER** expose `CMC_API_KEY` on the client side or commit it to GitHub.
- All CMC API calls MUST go through Next.js Route Handlers (`src/app/api/cmc/.../route.ts`) reading `process.env.CMC_API_KEY` via the header `X-CMC_PRO_API_KEY`.
- Implement simple in-memory caching (e.g., 60 seconds TTL) in the API routes to avoid hitting rate limits during demo/testing.

## 3. CMC API Endpoints to Integrate
Check CMC RWA API documentation (`https://coinmarketcap.com/api/documentation/pro-api-reference/real-world-assets`) and integrate:
1. Primary RWA listings/quotes endpoint (`GET /v5/real-world-assets/assets/list`, plus issuers `/v5/real-world-assets/issuers/list`, asset info `/v5/real-world-assets/info`, latest quotes `/v5/real-world-assets/quotes/latest`, and historical quotes `/v5/real-world-assets/quotes/historical` — with automatic fallback to `/v1/cryptocurrency/category` or `/v1/cryptocurrency/listings/latest` filtered if a specific RWA endpoint requires higher tier; endpoint paths easily configurable in `src/lib/cmc.ts`).
2. Global/market metrics endpoint (`GET /v1/global-metrics/quotes/latest`) for comparison.

## 4. Core Features & UI
- **Header:** App logo ("RWA Pulse"), live status badge ("Live CMC API"), Refresh button, and a **"View API Evidence"** button.
- **Top KPI Cards (4 cards):**
  1. Total RWA Market Cap (USD)
  2. Total 24h Trading Volume (USD)
  3. Top 24h Gainer (Name + %)
  4. Highest Liquidity Ratio (24h Volume / Market Cap)
- **Interactive Charts (Recharts):**
  - Bar Chart: Top 10 RWA assets by Market Cap vs 24h Volume.
  - Pie/Donut Chart: Market share distribution of Top 5 RWA assets vs Others.
- **RWA Screener Table:**
  - Columns: Rank, Asset Name & Symbol, Price (USD), 24h Change (%), 7d Change (%), Market Cap, 24h Volume, Vol/MCap Ratio.
  - Features: Search by name/symbol, Sort by any numeric column, Quick filter pills (e.g., "All", "Top Gainers", "High Liquidity").
- **Live API Evidence Drawer/Modal (Hackathon Winning Feature):**
  - When clicked, displays the exact CMC API endpoint URL called, HTTP Status (`200 OK`), response timestamp, latency (ms), and a formatted JSON preview of the live response (with API key redacted). This proves real API usage to judges.

## 5. Deliverables in Repo
- Provide a clean `.env.example` file with `CMC_API_KEY=your_api_key_here`.
- Write a detailed `README.md` including:
  - Setup instructions
  - Explicit list of CMC API endpoints used
  - Sample real JSON response
  - A dedicated **"CMC API Feedback"** section (what worked well and what could be improved).
