# TokenWise — Project Retrospective

## What Went Well

1. **Strict Separation of AI and Financial Math:** Keeping Gemini strictly for natural-language extraction (`POST /api/v1/analyze`) while running 100% deterministic JavaScript for cost calculations eliminated hallucinated pricing and made every number reproducible and testable.
2. **Disjoint-Bucket Waterfall:** Modeling Model Downgrade, Prompt Caching, Batch Pricing, Smart Routing, and the assumed 20% Committed-Capacity Discount as sequential non-overlapping pools guaranteed zero double-counting by construction.
3. **Honest Pricing Catalogue:** Checking official provider pages surfaced real-world nuances — open-weights Meta Llama lacks a single first-party API price, legacy DeepSeek aliases (`deepseek-chat`, `deepseek-reasoner`) retired in July 2026, and `gemini-3.8-flash` has a scheduled price change on January 1, 2027.
4. **Failure Isolation:** MongoDB, Gemini, and Resend failures are handled independently. An email failure or missing API key never deletes or invalidates a saved public report.

## Challenges & Bugs Caught

1. **Import path typo in `ResultsPage.jsx`:** Initial Vite build caught `../common/` vs `../components/common/`; fixed immediately.
2. **Reverse-proxy rate limiting (`trust proxy`):** Without `app.set("trust proxy", 1)` in production, Express behind Render sees the proxy IP instead of client IPs, risking shared rate-limit lockouts. Fixed in Sprint 6.
3. **CORS trailing slash mismatch:** Added `.replace(/\/+$/, "")` normalization in `env.js` and `app.js` so `https://app.vercel.app/` and `https://app.vercel.app` match cleanly.
4. **Pre-existing secrets in `backend/.env.example`:** Discovered during Sprint 5/6 inspection and flagged as a critical blocker requiring manual rotation and replacement with placeholders before Git push.
5. **Large single frontend bundle:** Recharts + Zod initially produced a `>1MB` bundle; mitigated in Sprint 6 with `React.lazy` route splitting and Vite `manualChunks`.

## What We Would Do Next

1. Replace in-memory Gemini daily budget tracker (`budgetTracker.js`) and in-memory `express-rate-limit` stores with persistent MongoDB/Redis storage for multi-instance scaling.
2. Add independent, reproducible benchmark citations to upgrade `modelDowngrade` and `smartModelRouting` from `provider_positioning_only` to benchmark-backed evidence.
3. Model cache write surcharges (Anthropic `1.25×`/`2.0×`) and hourly context cache storage fees (Google).
4. Add end-to-end Playwright browser checks in CI after deploying preview environments.
5. Conduct real user interviews and log verified feedback in `docs/CUSTOMER_CONVERSATIONS.md`.
