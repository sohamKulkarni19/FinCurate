# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyday Indian retail investors and DIY portfolio builders evaluating Indian mutual funds to make better-informed investment decisions.

## Product Purpose

FinCurate 2.0 is a zero-friction, data-driven mutual fund discovery, analysis, and comparison web application. It helps users evaluate funds through interactive Rolling XIRR return graphs, risk-adjusted performance ratios (Sharpe, Sortino, Beta, Alpha, Capture Ratios, Information Ratio), and side-by-side comparison without requiring signup or login. It is an informational decision-support tool and does not act as a financial advisor or recommend funds to invest in.

## Positioning

Accessible, signup-free mutual fund analytics featuring easy-to-use Rolling XIRR return graphs and transparent, institutional-grade risk-adjusted metrics backed by live AMFI/MFapi and Nifty 50 data.

## Operating Context

- Zero-authentication public web experience (`/` fund screener, `/fund/[id]` fund detail, `/compare` side-by-side comparison, `/credits`, `/contact`).
- Built for the Indian mutual fund market with INR (`Rs.` / rupee symbol) currency formatting.
- Visual design language is intentionally open to evolution where stronger options improve clarity and decision-making.

## Capabilities and Constraints

- **Data Source & Lazy Caching:** Scheme master data and historical NAVs (`DD-MM-YYYY`) are fetched from `api.mfapi.in` (`src/lib/mfapi.ts`). `src/lib/schemes.ts` caches `NavObservation` rows in Prisma Postgres and only re-fetches when missing or older than 24 hours (`lastSyncedAt < oneDayAgo`). Bulk scripts must throttle concurrency (e.g., 5 workers with backoff in `scripts/recompute-all-ratios.ts`) to avoid HTTP 429 rate limits and avoid writing full `NavObservation` rows across all 37,000+ schemes during analytics-only updates.
- **Benchmark Dependency:** Beta, Alpha, Capture Ratios, and Information Ratio depend on Nifty 50 (`^NSEI`) quotes synced from Yahoo Finance into `BenchmarkObservation` (`scripts/fetch-benchmark.ts`).
- **Financial Math Assumptions:** `src/lib/analytics.ts` uses `RISK_FREE_RATE = 0.06` (6% annual) and `TRADING_DAYS_PER_YEAR = 252`; `src/domain/math.ts` computes CAGR over `365.2425` days/year. Sortino uses full-sample downside deviation below daily MAR (`(1 + 0.06)^(1/252) - 1`). Sharpe, Sortino, and Information Ratio enforce a `0.001` annualized volatility/tracking-error floor so flat-NAV overnight/liquid funds do not produce extreme ratios.
- **Data & UI NaN Safety:** PostgreSQL `float8` stores `NaN` and sorts it above real numbers. All database writes must sanitize non-finite numbers to `null`, and UI components must display `-` for missing or non-finite values.
- **No Advisory Role:** Must not recommend funds or act as a financial advisor. No formal SEBI or investment-advice disclaimer currently exists in the UI or `README.md`; if any future surface could be read as prescriptive, include an explicit "educational/informational only, not investment advice" disclaimer.
- **Platform Guardrails:** Next.js 16.2.12 and Prisma 7 (`@prisma/adapter-pg`) conventions apply.

## Brand Commitments

- **Attribution:** Preserve creator attribution (Soham Kulkarni, `soham.kulkarni.1905@gmail.com`) and data-source credits (`api.mfapi.in` / AMFI and Yahoo Finance `^NSEI`) on `/credits`.
- **Market Conventions:** Indian retail mutual fund terminology and INR formatting.

## Evidence on Hand

- Live AMFI / `api.mfapi.in` scheme catalog (37,000+ schemes) and historical NAV observations in Prisma Postgres.
- Nifty 50 (`^NSEI`) historical benchmark observations from Yahoo Finance.
- Working Next.js routes (`/`, `/fund/[id]`, `/compare`, `/credits`, `/contact`).
- **Explicit Absences:** No user accounts/authentication, and no formal SEBI/investment-advice disclaimer copy in the UI yet.

## Product Principles

1. **Zero-Friction Access:** Keep fund discovery, Rolling XIRR graphs, and comparisons usable immediately with no signup or login.
2. **Data-Driven Decision Support, Never Advice:** Present objective analytics clearly without recommending funds or acting as a financial advisor.
3. **Numerical & Storage Integrity:** Preserve fixed risk-free/day-count assumptions, volatility floors, `null` sanitization in Postgres, and `-` UI fallbacks.
4. **Respect Upstream Limits:** Maintain 24-hour lazy NAV caching and throttled batch synchronization against MFapi and Yahoo Finance.
5. **Preserve Attribution:** Keep creator and data-source credits intact across updates.
