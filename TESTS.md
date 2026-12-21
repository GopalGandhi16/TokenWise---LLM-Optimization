# TokenWise — Test Suite & Verification Report

Verified automated test results across **Sprints 1–6**.

---

## Commands

```bash
# Run ALL backend tests (Vitest + Supertest + Sprint 3 Node tests)
npm --prefix backend test

# Individual backend suites
npm --prefix backend run test:cost      # Sprint 4 cost engine (Vitest)
npm --prefix backend run test:reports   # Sprint 5 reports/leads/email (Vitest)
npm --prefix backend run test:api       # Sprint 6 HTTP integration (Supertest + Vitest)
npm --prefix backend run test:analyze   # Sprint 3 Gemini extraction (Node test runner)

# Frontend unit tests
npm --prefix frontend test

# Frontend production build verification
npm --prefix frontend run build
```

---

## Verified Results Summary

| Suite | File | Runner | Passed / Total | Duration |
| --- | --- | --- | :---: | ---: |
| Cost Engine (Sprint 4) | `backend/tests/costEngine.test.js` | Vitest `v5.1.2` | **13 / 13** | `70ms` |
| Reports, Leads & Email (Sprint 5) | `backend/tests/reportsAndLeads.test.js` | Vitest `v5.1.2` | **10 / 10** | `66ms` |
| HTTP API Integration (Sprint 6) | `backend/tests/apiIntegration.test.js` | Supertest + Vitest | **8 / 8** | `229ms` |
| Gemini Extraction (Sprint 3) | `backend/tests/analyze.test.js` | `node --test` | **8 / 8** | `731ms` |
| Frontend Form Mapper | `frontend/tests/aiFormMapper.test.js` | `node --test` | **3 / 3** | `223ms` |
| **Total Automated Tests** | — | — | **42 / 42** | **All Passing** |

---

## Sprint 6 Supertest Coverage (`backend/tests/apiIntegration.test.js`)

1. `GET /api/v1/health` — `200`, Helmet `x-content-type-options: nosniff`, no stack traces.
2. `GET /api/v1/calculate/pricing` — `200`, verified USD catalogue with supported/unsupported flags.
3. `POST /api/v1/calculate` — `200`, full 5-strategy waterfall, spoofed frontend prices ignored.
4. `POST /api/v1/calculate` — `400` on negative inputs, `422` when all models are unsupported.
5. `POST /api/v1/reports` & `GET /api/v1/reports/:reportId` — `400` on invalid payload/ID, safe `503 DATABASE_UNAVAILABLE` when MongoDB is disconnected.
6. `POST /api/v1/leads` — `400 INVALID_LEAD_INPUT` on invalid email.
7. Security boundaries — CORS blocks untrusted origins (`403`), unknown route (`404`), malformed JSON (`400`), oversized payload `>64kb` (`413`).
8. Rate limiter — returns HTTP `429 RATE_LIMIT_EXCEEDED` when threshold is exceeded.

---

## Not Executed Live (Honest Disclosure)

- **Live MongoDB Atlas read/write**, **live Gemini API calls**, and **live Resend email delivery** are intentionally mocked/isolated in automated tests so zero real credits or database mutations occur.
- **GitHub Actions CI**, **Vercel/Render live deployment**, and **Lighthouse mobile scores** require pushing to GitHub and connecting cloud accounts; none are claimed as completed without live verification.
