# TokenWise — Product Metrics & Tracking Plan

> **Honesty Note:** This document defines *what* metrics TokenWise can track once deployed with live MongoDB Atlas and Resend credentials. **No production usage stats, customer feedback, or email delivery rates are fabricated or claimed here.**

---

## Core Metrics to Track in Production

| Metric | Source | Formula / Query Hint | Current Live Status |
| --- | --- | --- | --- |
| Saved Reports Created | `reports` collection | `countDocuments({ status: "active" })` | Pending live MongoDB deployment |
| Deduplicated Saves Reused | `POST /api/v1/reports` logs | Ratio of `reused: true` vs total saves | Pending live traffic |
| Average Estimated Savings % | `reports` collection | Average of `savingsPercentage` across active reports (split technical vs assumed discount) | Pending live traffic |
| Public Report Views | App analytics / route logs | Requests to `GET /api/v1/reports/:reportId` | Pending live traffic |
| Lead Conversion Rate | `leads` vs `reports` | Distinct `reportId` in `leads` ÷ total active `reports` | Pending live traffic |
| Email Delivery Success Rate | `leads` collection | `count({ emailStatus: "sent" }) ÷ count({ emailStatus: { $in: ["sent", "failed"] } })` | Pending live Resend domain verification |
| Gemini Extraction Failures | Sprint 3 API logs | Count of `AI_*` errors / `DAILY_BUDGET_EXCEEDED` | Pending live traffic |

---

## Important Analytical Distinctions

- Always segment **technical savings** (Downgrade, Caching, Batch, Routing) separately from the **Meterline Committed-Capacity Discount** (configurable 20% product assumption scenario).
- Never treat the internal **Cost Efficiency Score (0–100)** as an industry-standard benchmark.
- Never report `emailStatus: "skipped_unconfigured"` or `"failed"` as delivered emails.
