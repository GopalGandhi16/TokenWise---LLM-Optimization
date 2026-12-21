# TokenWise — Build Log

> **Honesty & Compliance Note:**  
> This repository's verified implementation session recorded here took place on **`2026-12-20`** inside a local workspace where `.git` is not yet initialized. Per project integrity rules, **no historical dates, commits, or 6 separate daily entries have been fabricated or backdated**. Once you initialize Git and continue iterating across multiple days, append real dated entries below.

---

## 2026-12-20 — Sprints 4, 5 & 6 Implementation & Readiness Audit

- **Sprint 4 (Deterministic Cost Engine & Optimization):**
  - Built centralized official pricing catalogue (`backend/src/data/model-pricing/modelPricing.js`, 22 models: 17 supported USD rates, 5 explicitly marked unsupported — open-weights Meta Llama and retired DeepSeek aliases).
  - Implemented pure JavaScript base cost engine (`calculateBaseCost.js`), 5 sequential optimization modules (`modelDowngrade.js`, `promptCaching.js`, `batchPricing.js`, `smartModelRouting.js`, `committedCapacityDiscount.js`), disjoint-bucket waterfall (`runOptimizationWaterfall.js`), and deterministic 0–100 Cost Efficiency Score.
  - Added `POST /api/v1/calculate` and `GET /api/v1/calculate/pricing` with Zod validation that ignores frontend-supplied prices.
  - Built Recharts results dashboard (`ResultsPage.jsx`) and debounced server-backed `WhatIfSimulator.jsx`.
- **Sprint 5 (MongoDB Persistence, Lead Capture & Public Reports):**
  - Added `Report` and `Lead` Mongoose schemas with deduplication fingerprint (`SHA-256`), cryptographic `tw_...` public IDs, and strict public projection (`toPublicReportDTO()` strips emails, `_id`, `__v`, `fingerprint`).
  - Integrated official **Resend** SDK with HTML-escaped responsive email template and failure-isolated delivery (`emailStatus` truthfully tracks `sent`, `failed`, or `skipped_unconfigured`).
  - Added `POST /api/v1/reports`, `GET /api/v1/reports/:reportId`, `POST /api/v1/leads`, and route-specific rate limiters.
  - Built public `/report/:reportId` page and post-results optional email capture card.
- **Sprint 6 (Production Readiness, CI/CD & Documentation):**
  - Added `app.set("trust proxy", 1)` for production reverse proxies (Render), trailing-slash normalization on CORS origins, `frontend/vercel.json`, `render.yaml`, and `.github/workflows/ci.yml`.
  - Optimized Vite bundle splitting (`manualChunks`) and route lazy-loading (`React.lazy` + `Suspense`) in `App.jsx`, plus updated `<meta name="description">`.
  - Added missing documentation files honestly without fabricating history, customer interviews, screenshots, or Lighthouse scores.
  - Flagged pre-existing credentials inside `backend/.env.example` for immediate manual rotation and cleanup.

---

## Remaining Assignment Compliance Gaps

- Workspace has no `.git` repository yet (so no verified 5-day commit history exists in this session).
- Live GitHub Actions CI run, Render deployment, Vercel deployment, MongoDB Atlas live round-trip, Resend live email delivery, screenshots, demo video, and deployed Lighthouse scores require external accounts/credentials and manual execution.
