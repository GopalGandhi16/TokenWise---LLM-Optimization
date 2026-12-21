# TokenWise — Architecture Guide

This document explains how TokenWise is structured in **Sprint 1** using simple, beginner-friendly language.

---

## High-Level Overview

TokenWise uses a **two-part (decoupled) architecture**:

1. **Frontend (React + Vite)** — Runs in the user's browser and handles the visual interface and navigation.
2. **Backend (Node.js + Express)** — Runs on a server, exposes REST API endpoints, enforces security/validation, and talks to MongoDB Atlas.
3. **Database (MongoDB Atlas)** — Cloud database managed via **Mongoose** for storing application data in future sprints.

```mermaid
flowchart LR
  User["User Browser"] -->|"Loads UI"| Frontend["React + Vite Frontend\n(localhost:5173)"]
  Frontend -->|"Axios HTTP Request\nGET /api/v1/health"| Backend["Express REST API\n(localhost:5000)"]
  Backend -->|"JSON Response"| Frontend
  Backend <-->|"Mongoose ODM"| DB["MongoDB Atlas"]
```

---

## 1. Frontend Architecture (`frontend/`)

The frontend is a Single Page Application (SPA) written purely in JavaScript.

| Folder / File | Purpose |
| --- | --- |
| `src/main.jsx` | Entry point that mounts React into `index.html`. |
| `src/App.jsx` | Sets up **React Router** routes (`/` for `LandingPage`, `*` for `NotFoundPage`). |
| `src/index.css` | Loads **Tailwind CSS** and defines custom brand theme colors and fonts. |
| `src/components/layout/` | Shared page chrome: `Navbar`, `Footer`, and `MainLayout`. |
| `src/components/common/` | Reusable UI components: `BrandLogo`, `StatusBadge`, and `ApiStatusCard`. |
| `src/pages/` | Top-level screens (`LandingPage.jsx`, `NotFoundPage.jsx`). |
| `src/services/` | Network layer: `apiClient.js` (Axios instance) and `healthService.js`. |
| `src/hooks/` | Reusable React logic (`useApiHealth.js`) to call the API and track loading/error states. |
| `src/utils/` | Shared constants (`APP_NAME`, `API_BASE_URL`). |

**Why this separation matters:**  
UI components do not directly hardcode API URLs or raw `fetch`/`axios` calls. If the backend URL changes in production (e.g., Render), you only change one environment variable (`VITE_API_URL`).

---

## 2. Backend Architecture (`backend/`)

The backend uses **Node.js with Express.js and ES Modules** (`"type": "module"` in `package.json`, allowing modern `import`/`export` syntax).

| Folder / File | Purpose |
| --- | --- |
| `src/server.js` | Starts the HTTP server, triggers the MongoDB connection, and handles graceful shutdown (`SIGINT`/`SIGTERM`). |
| `src/app.js` | Configures Express middleware (`helmet`, `cors`, `morgan`, JSON parser), mounts `/api/v1` routes, and attaches error handlers. |
| `src/config/env.js` | Reads `.env` using `dotenv` and exports a single clean config object with safe defaults. |
| `src/config/db.js` | Connects to MongoDB Atlas via Mongoose and tracks database status (`connected`, `disconnected`, etc.). |
| `src/routes/` | Maps URL paths (like `/api/v1/health`) to controller functions. |
| `src/controllers/` | Handles HTTP requests and sends structured JSON responses. |
| `src/middleware/` | Centralized `notFoundHandler` (404) and `errorHandler` (consistent JSON error format). |
| `src/models/` | Reserved for Mongoose schemas in upcoming sprints. |
| `src/services/` | Reserved for core business logic and third-party APIs (Gemini, Resend) in later sprints. |
| `src/utils/` | Reserved for shared helper functions. |

**Why `app.js` and `server.js` are separated:**  
`app.js` builds the Express application without starting a network port. `server.js` starts listening on `PORT` and connects the database. This keeps startup logic clean and makes automated testing much easier later.

---

## 3. API Communication

1. The backend URL is stored in `frontend/.env` as:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. `src/services/apiClient.js` creates one reusable **Axios** instance with:
   - `baseURL` set to `VITE_API_URL`
   - A request timeout (`8000ms`)
   - A response interceptor that converts raw network/server errors into friendly error messages
3. `src/services/healthService.js` calls `apiClient.get("/health")` and measures latency.
4. `src/hooks/useApiHealth.js` manages `checking`, `online`, and `offline` states so `ApiStatusCard` stays simple and readable.
5. On the backend, **CORS** checks the request origin against `FRONTEND_URL` so only allowed frontend domains can read API responses from a browser.

---

## 4. MongoDB Connection Approach

MongoDB Atlas connectivity lives in `backend/src/config/db.js`.

Key design decisions:
- **No hardcoded credentials:** `MONGODB_URI` is always read from environment variables.
- **Placeholder detection:** If `MONGODB_URI` is missing or still set to `your_mongodb_connection_string`, the server logs a clear warning instead of trying to connect to an invalid URL.
- **Non-blocking startup:** `server.js` starts listening immediately before awaiting the database connection.
- **Fault tolerance:** If MongoDB fails to connect or disconnects temporarily, the Express server **does not crash**. Instead, it logs the status clearly and continues serving `/api/v1/health` with `"database": "disconnected"`.
- **Short selection timeout:** `serverSelectionTimeoutMS: 5000` prevents connection attempts from hanging for too long when Atlas is unreachable.

---

## 5. Request–Response Flow (`GET /api/v1/health`)

```mermaid
sequenceDiagram
  participant UI as LandingPage / ApiStatusCard
  participant Hook as useApiHealth
  participant Axios as apiClient (Axios)
  participant Express as Express Middleware (app.js)
  participant Route as healthRoutes -> healthController
  participant DB as Mongoose Connection State

  UI->>Hook: Component mounts (or user clicks Re-check)
  Hook->>Axios: checkApiHealth() -> GET /health
  Axios->>Express: HTTP GET http://localhost:5000/api/v1/health
  Express->>Express: helmet -> cors -> morgan -> json parser
  Express->>Route: Matches /api/v1/health
  Route->>DB: getDatabaseStatus()
  DB-->>Route: "connected" or "disconnected"
  Route-->>Axios: 200 OK { success: true, message, database }
  Axios-->>Hook: Parsed response + latencyMs
  Hook-->>UI: Updates Online/Offline and DB status badges
```

If a user requests an unknown route (for example `GET /api/v1/unknown`):
1. Express skips `/api/v1/health` and reaches `notFoundHandler`.
2. `notFoundHandler` creates a `404` error and passes it to `next(error)`.
3. `errorHandler` returns a consistent JSON response:
   ```json
   {
     "success": false,
     "message": "Route not found: GET /api/v1/unknown"
   }
   ```

---

## 6. Environment & Security Rules

- Backend secrets (`MONGODB_URI`, `GEMINI_API_KEY`, `RESEND_API_KEY`) stay **only** in `backend/.env`.
- Frontend only receives `VITE_*` variables (`VITE_API_URL`), which are safe to expose publicly.
- `.gitignore` excludes all real `.env` files while keeping `.env.example` templates committed for easy onboarding.

---

## 7. Sprint 4 — Deterministic Cost Engine & Optimization Waterfall

TokenWise strictly separates **AI extraction** (Gemini, Sprint 3) from **financial math** (pure JavaScript on the backend, Sprint 4). Gemini **never** calculates prices, costs, savings, or scores.

### Core Modules

| Module | Path | Responsibility |
| --- | --- | --- |
| Pricing Catalogue | `backend/src/data/model-pricing/modelPricing.js` | Centralized verified USD pricing per 1M tokens (`null` for unavailable rates; `supported: false` for unverified/retired models). |
| Base Cost Engine | `backend/src/services/cost-engine/calculateBaseCost.js` | Pure math: `monthlyInputTokens`, `monthlyOutputTokens`, `inputCost`, `outputCost`, `totalCost`. Rejects negative, `NaN`, and `Infinity`. |
| Efficiency Score | `backend/src/services/cost-engine/calculateEfficiencyScore.js` | Deterministic 0–100 heuristic score. |
| Model Downgrade | `backend/src/services/optimization/modelDowngrade.js` | Cheaper verified model matching quality tier; flags `needsVerification: true`. |
| Prompt Caching | `backend/src/services/optimization/promptCaching.js` | Verified cached-input read discount on eligible **input tokens only**. |
| Batch Pricing | `backend/src/services/optimization/batchPricing.js` | Official async batch discount on **uncached input + output tokens only**. |
| Smart Model Routing | `backend/src/services/optimization/smartModelRouting.js` | Splits **remaining** un-downgraded traffic across verified models. |
| Committed Capacity | `backend/src/services/optimization/committedCapacityDiscount.js` | Configurable assumed discount scenario (default 20%, **not** an official provider discount). |
| Waterfall Engine | `backend/src/services/optimization/runOptimizationWaterfall.js` | Orchestrates all 5 strategies sequentially against remaining traffic/cost. |
| Multi-Workload API | `backend/src/services/cost-engine/calculateWorkloads.js` | Aggregates supported workloads and reports unsupported models gracefully. |
| Calculate Controller | `backend/src/controllers/calculateController.js` | `POST /api/v1/calculate` and `GET /api/v1/calculate/pricing` with Zod validation (strips/ignores any frontend-supplied pricing). |

### Baseline Calculation Formulas

```text
monthlyInputTokens  = monthlyRequests * avgInputTokens
monthlyOutputTokens = monthlyRequests * avgOutputTokens
inputCost           = (monthlyInputTokens / 1_000_000) * inputPricePerMillionTokens
outputCost          = (monthlyOutputTokens / 1_000_000) * outputPricePerMillionTokens
totalCost           = inputCost + outputCost
```

### Optimization Waterfall Order & Double-Count Prevention

```mermaid
flowchart LR
  Base["0. Baseline Cost\n(100% Standard)"] --> D["1. Model Downgrade\n(Moves share X)"]
  D --> C["2. Prompt Caching\n(Eligible Input Only)"]
  C --> B["3. Batch Pricing\n(Uncached In + Out Only)"]
  B --> R["4. Smart Routing\n(Remaining 1-X Pool Only)"]
  R --> M["5. Committed-Capacity*\n(Assumed % on Remaining)"]
  M --> F["Final Monthly Cost\n(>= $0)"]
```

**Guaranteed Invariants:**
1. Each step receives `costBefore = previousStep.costAfter`.
2. Each step returns `costAfter = max(0, costBefore - savings)`.
3. Requests reassigned by **Model Downgrade** are placed in a separate billing bucket and **excluded** from **Smart Model Routing**.
4. **Prompt Caching** tracks `cachedInputTokens` and `uncachedInputTokens` separately; **Batch Pricing** never stacks on `cachedInputTokens`.
5. `0 <= totalSavings <= originalMonthlyCost` and `finalMonthlyCost >= 0`.
6. Repeated identical inputs always produce bit-for-bit identical outputs.

### Deterministic Cost Efficiency Score (0–100)

TokenWise computes a transparent internal heuristic score (NOT an industry-standard benchmark, NEVER AI-generated):

```text
score = round(
  0.40 * modelAlignmentScore +
  0.25 * cachingScore +
  0.20 * batchScore +
  0.15 * savingsCaptureScore
)
```

- **modelAlignmentScore (40%):** `min(1, referenceMinBlendedRate / effectiveOptimizedBlendedRate) * 100`
- **cachingScore (25%):** `avgInputTokens === 0 ? 100 : (supportsCaching ? cacheablePromptPercentage : 0)`
- **batchScore (20%):** `supportsBatch ? batchEligiblePercentage : 0`
- **savingsCaptureScore (15%):** `originalMonthlyCost > 0 ? min(1, totalSavings / originalMonthlyCost) * 100 : 100`

Bands: **80–100** = High Efficiency · **50–79** = Moderate Efficiency · **0–49** = Low Efficiency.

### Frontend Results & What-If Simulator

- Route `/results` renders `ResultsPage.jsx` with **Recharts** visualizations (Optimization Waterfall, Cost Comparison, Workload-Wise Breakdown).
- `WhatIfSimulator.jsx` debounces slider changes (300ms, clamped 0–100%) and calls `POST /api/v1/calculate` directly — **no duplicate math runs in React**.

---

## 8. Sprint 5 — MongoDB Persistence, Public Reports, Lead Capture & Email

Sprint 5 adds shareable persisted reports and optional email delivery **without adding login/signup**.

### Database Schema & Relationships (MongoDB Atlas + Mongoose)

No separate `Workload` collection is needed because each `Report` embeds an **immutable snapshot** of validated `workloadInputs`. That prevents later edits in a user's browser from altering previously shared reports.

```mermaid
erDiagram
  REPORT {
    string reportId PK "Unique URL-safe ID (tw_...)"
    string fingerprint "SHA-256 hash for deduping"
    string status "active | archived"
    string currency "USD"
    number originalMonthlyCost
    number finalMonthlyCost
    number totalSavings
    number savingsPercentage
    array workloadInputs "Embedded snapshot"
    array optimizationSteps "Sequential waterfall"
    array modelRecommendations
    date createdAt
  }

  LEAD {
    string email "Unique with reportId"
    string reportId FK "References Report.reportId"
    boolean consent
    string emailStatus "pending | sent | failed | skipped_unconfigured"
    string providerMessageId "Resend ID when confirmed"
    date createdAt
  }

  REPORT ||--o{ LEAD : "optionally emailed to"
```

### Report Creation & Deduplication Flow (`POST /api/v1/reports`)

1. Request passes `reportCreateRateLimiter` and Zod validation (`createReportRequestSchema`, reusing Sprint 4's `calculateRequestSchema`).
2. Frontend-provided prices, totals, or savings are **stripped and never trusted**.
3. Backend recalculates deterministically using `calculateWorkloads`.
4. Computes SHA-256 `fingerprint` of canonical inputs + simulation options + pricing verification date. If an active matching report already exists, returns `200 OK` with `reused: true`.
5. Otherwise generates a non-guessable cryptographic ID (`tw_` + 96 bits `crypto.randomBytes(12).toString("base64url")`), saves to MongoDB, and returns `201 Created` with `reportId` and `publicUrl`.

### Public Report Privacy (`GET /api/v1/reports/:reportId`)

- Requires **no authentication**.
- Validates `reportId` against strict URL-safe regex (`REPORT_ID_REGEX`) before querying MongoDB.
- Projects strictly via `toPublicReportDTO()` — explicitly strips `_id`, `__v`, `fingerprint`, and **never** includes or queries `Lead` email addresses.
- Public UI route: `/report/:reportId` (`ReportPage.jsx`).

### Lead Capture & Resend Email Delivery (`POST /api/v1/leads`)

1. Frontend shows `ReportEmailCaptureCard` **strictly after** full calculation results are rendered.
2. Users can generate/copy the public report URL **without providing an email**.
3. When an email is submitted with explicit consent, `leadRateLimiter` + Zod validate the payload.
4. Verifies the referenced `reportId` exists in MongoDB (`404` otherwise).
5. Uses compound unique index `{ email, reportId }` to avoid duplicate lead records and prevent repeat spam once `emailStatus === "sent"`.
6. Sends a responsive HTML + plain-text email via the official **Resend** SDK (`backend/src/services/email/emailService.js`). All dynamic template fields are HTML-escaped.
7. **Failure isolation:** If `RESEND_API_KEY` / `RESEND_FROM_EMAIL` is missing or Resend fails, the saved report **remains intact and viewable**, `emailStatus` is recorded truthfully (`skipped_unconfigured` or `failed`), and the UI never claims an email was delivered unless Resend returns a confirmed message ID.
