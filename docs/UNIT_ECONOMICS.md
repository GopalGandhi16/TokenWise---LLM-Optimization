# TokenWise — Unit Economics (Planning Model)

> **Honesty Note:** All figures below are **planning estimates and stated assumptions** based on public infrastructure/API pricing as of `2026-12-20`. They are **not** actual revenue, burn, or customer metrics.

---

## 1. Variable Cost per User Analysis Session (Estimated)

| Cost Driver | Basis / Assumption | Estimated Cost per Session |
| --- | --- | ---: |
| Gemini Workload Extraction (`gemini-3.5-flash-lite`) | Optional. Assumes ~1,500 input + ~500 output tokens at $0.30/1M in, $2.50/1M out | ~$0.0017 |
| Deterministic Cost Engine (`/calculate`) | Pure JavaScript CPU math (<5ms) | ~$0.0000 |
| MongoDB Atlas Storage (`Report` + `Lead`) | ~15 KB JSON per saved report | Negligible on M0 / M10 tiers |
| Resend Transactional Email | Optional. Free tier covers initial low volume; paid plans scale per 1K emails | ~$0.000–$0.001 |
| **Total Variable Cost / Session** | Assuming 1 AI extraction + 1 saved report + 1 email | **~$0.002–$0.003** |

## 2. Fixed Monthly Infrastructure Baseline (MVP)

- **Vercel (Frontend):** Free Hobby tier (or Pro if commercial usage requires).
- **Render (Backend):** Free tier (spins down on idle) or Starter always-on instance (~$7/month).
- **MongoDB Atlas:** M0 free cluster for MVP testing; paid tier for backups & SLA as reports grow.
- **Resend:** Free tier for initial launch; paid tier as email volume scales.
- **Gemini Daily Cap Guard:** Configurable via `DAILY_LLM_BUDGET_USD` (default `$5/day`, max ~$150/month worst-case per instance).

## 3. Potential Monetization Options (Future Sprints — Not Implemented)

- **Lead-gen / Advisory:** Free calculator feeding optional optimization reviews or Meterline committed-capacity inquiries (must clearly separate hypothetical discounts from verified provider pricing).
- **Team SaaS Tier:** Workspaces, authentication, live API usage ingestion, alert webhooks, and scheduled pricing-change monitoring.
- **Important Constraint:** Do not assume high conversion rates before validating with real customer conversations (`docs/CUSTOMER_CONVERSATIONS.md`).
