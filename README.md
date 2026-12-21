# TokenWise

**TokenWise** is an LLM API Cost Optimization SaaS platform built with a clean, JavaScript-only full-stack architecture (React + Vite + Express + MongoDB Atlas + Mongoose).

> **Current Status:** **Sprint 5 Complete** — Dashboard, MongoDB Persistence, Lead Capture & Public Reports (plus Sprint 1–4 foundation, workload entry, Gemini extraction, deterministic cost engine, optimization waterfall, and What-If simulator).

---

## Technology Stack

### Frontend
- **React.js** (JSX) + **Vite**
- **Tailwind CSS** + **Lucide React**
- **Recharts** (Waterfall, Cost Comparison, and Workload Breakdown charts)
- **React Router** (`/`, `/calculator`, `/results`, `/report/:reportId`)
- **React Hook Form** + **Zod** + **Axios**

### Backend
- **Node.js** (ES Modules, JavaScript only)
- **Express.js** REST API
- **MongoDB Atlas** + **Mongoose** (`Report` and `Lead` models)
- **Nodemailer** (Gmail SMTP) & **Resend** official JavaScript SDK (switchable transactional report email providers)
- **Google Gen AI SDK** (`@google/genai`) — extraction only, never cost math
- **Zod**, **Helmet**, **CORS**, **Morgan**, **express-rate-limit**, **dotenv**
- **Vitest** + **Node test runner**

---

## Key Features by Sprint

1. **Sprint 1 — Foundation:** React + Express + MongoDB Atlas connection, health endpoint, landing page.
2. **Sprint 2 — Workloads:** Manual workload form, 6-provider / 22-model catalogue, `localStorage` persistence.
3. **Sprint 3 — AI Assistant:** Natural-language workload extraction via Gemini (`POST /api/v1/analyze`) with strict Zod validation & daily budget tracker.
4. **Sprint 4 — Deterministic Cost Engine:** Pure JavaScript pricing catalogue (`modelPricing.js`), base cost math, 5-strategy sequential waterfall (no double-counting), deterministic Cost Efficiency Score, Recharts dashboard, and debounced What-If Simulator (`POST /api/v1/calculate`).
5. **Sprint 5 — Persistence, Public Reports & Lead Capture:**
   - MongoDB persistence (`Report` and `Lead` models) with deterministic deduplication fingerprinting.
   - Shareable public reports at `/report/:reportId` (no login or signup required; private lead emails never exposed).
   - Optional lead capture shown **after** results are displayed (`POST /api/v1/leads`).
   - Transactional HTML/text email delivery via **Gmail SMTP (Nodemailer)** or **Resend**, switchable via `EMAIL_PROVIDER` (gracefully handles unconfigured or failed delivery without invalidating saved reports).

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Rate Limited | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/v1/health` | No | API and MongoDB connection status |
| `POST` | `/api/v1/analyze` | Yes | Gemini natural-language workload extraction (no cost math) |
| `POST` | `/api/v1/calculate` | No | Deterministic cost & optimization waterfall calculation |
| `GET` | `/api/v1/calculate/pricing` | No | Verified USD pricing catalogue & supported flags |
| `POST` | `/api/v1/reports` | Yes | Recalculate server-side, persist report to MongoDB, return unique `reportId` & public URL |
| `GET` | `/api/v1/reports/:reportId` | Yes | Public report retrieval (no auth, no private emails or internal IDs) |
| `POST` | `/api/v1/leads` | Yes | Save optional email consent linked to a report and attempt delivery via configured email provider (Gmail SMTP or Resend) |

---

## Environment Variables Setup

Never commit real `.env` files or secrets to Git. Copy `.env.example` to `.env` in both `backend/` and `frontend/`.

### Backend (`backend/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Runtime environment | `development` |
| `FRONTEND_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `PUBLIC_APP_URL` | Base URL used when building shareable `/report/:reportId` links | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB Atlas connection string | `your_mongodb_connection_string` |
| `GEMINI_API_KEY` | Gemini API key (Sprint 3 extraction only) | `your_gemini_api_key` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` |
| `EMAIL_PROVIDER` | Active transactional email provider (`gmail` or `resend`) | `gmail` |
| `GMAIL_USER` | Gmail address used for SMTP authentication | `your_gmail_address@gmail.com` |
| `GMAIL_APP_PASSWORD` | 16-character Gmail App Password (not your regular Gmail password) | `your_gmail_app_password` |
| `RESEND_API_KEY` | Resend API key (alternative provider once a domain is verified) | `your_resend_api_key` |
| `RESEND_FROM_EMAIL` | Verified sender email address/domain in Resend | `your_verified_sender_email` |
| `DAILY_LLM_BUDGET_USD` | Daily Gemini extraction budget cap | `5` |

### Frontend (`frontend/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api/v1` |

---

## Running & Testing

```bash
# Start backend (port 5000)
npm --prefix backend run dev

# Start frontend (port 5173)
npm --prefix frontend run dev

# Run all backend tests (Vitest + Node test runner)
npm --prefix backend test

# Run frontend unit tests
node --test frontend/tests/aiFormMapper.test.js

# Build frontend production bundle
npm --prefix frontend run build
```

---

## Documentation

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — System design, waterfall, DB schemas, privacy & email flows
- [docs/PRICING_SOURCES.md](./docs/PRICING_SOURCES.md) — Verified official provider pricing URLs & dates
- [docs/MODEL_TIERS.md](./docs/MODEL_TIERS.md) — Model tiers & quality suitability assumptions
- [docs/PROMPTS.md](./docs/PROMPTS.md) — Gemini extraction prompt & Zod validation rules
- [docs/BUILD_LOG.md](./docs/BUILD_LOG.md) — Honest build log & remaining compliance gaps
- [docs/RETRO.md](./docs/RETRO.md) — Engineering retrospective & next steps
- [TESTS.md](./TESTS.md) — Full automated test coverage & actual verified results
- [docs/METRICS.md](./docs/METRICS.md) — Product metrics tracking plan
- [docs/GTM.md](./docs/GTM.md) — Go-To-Market launch plan
- [docs/UNIT_ECONOMICS.md](./docs/UNIT_ECONOMICS.md) — Planning-level unit economics estimates
- [docs/CUSTOMER_CONVERSATIONS.md](./docs/CUSTOMER_CONVERSATIONS.md) — Empty interview log template (no fabricated entries)
- [docs/LANDING_COPY.md](./docs/LANDING_COPY.md) — Messaging & copy guidelines

---

## Production Deployment Guide (Manual Steps)

> **Status Note:** Deployment configurations (`frontend/vercel.json`, `render.yaml`, `.github/workflows/ci.yml`) are ready in this repository. Actual cloud deployment has **not** been executed here because no GitHub/Vercel/Render account access is available in this environment.

### 1. Security Pre-Check (Do This First!)
- Initialize Git (if not already done), verify `.gitignore` excludes `.env`, `backend/.env`, `frontend/.env`.
- **Rotate and remove any real credentials accidentally placed in `backend/.env.example`** before your first push.
- Keep secrets strictly inside hosting dashboards (Render / Vercel) — never in Git.

### 2. MongoDB Atlas (Database)
1. Create a free M0 (or higher) cluster in MongoDB Atlas.
2. Create a dedicated database user with a strong password.
3. Configure Network Access to allow Render's outbound IPs (or `0.0.0.0/0` only if required by dynamic free-tier IPs, paired with strong auth).
4. Copy the `mongodb+srv://...` connection string for Render's `MONGODB_URI`.

### 3. Transactional Email (Gmail SMTP or Resend)

TokenWise supports switching between **Gmail SMTP (Nodemailer)** and **Resend** using the `EMAIL_PROVIDER` environment variable. Email is completely optional — report generation and public report links continue to work even if email credentials are missing.

#### Option A: Gmail SMTP via Nodemailer (Default — no custom domain required)
1. Sign in to the Gmail account you want to send from and enable **2-Step Verification** in **Google Account → Security**.
2. Go to **Google Account → Security → App passwords** (or search *App passwords* in your Google Account).
3. Create a new app password (e.g., label it `TokenWise`) and copy the generated 16-character password.
   - **Important:** Do **not** use your regular Gmail login password.
4. Add the following to `backend/.env` (or your hosting dashboard):
   ```env
   EMAIL_PROVIDER=gmail
   GMAIL_USER=your_gmail_address@gmail.com
   GMAIL_APP_PASSWORD=your_16_char_app_password
   ```
5. TokenWise connects to Gmail SMTP using `smtp.gmail.com` on port `465` with `secure: true`. Credentials stay strictly on the backend and are never exposed to the frontend or returned in error messages.

#### Option B: Resend (Alternative — requires a verified domain)
1. Create an account at <https://resend.com> and add/verify your custom sender domain.
2. Generate an API key and set these variables in `backend/.env` (or your hosting dashboard):
   ```env
   EMAIL_PROVIDER=resend
   RESEND_API_KEY=your_resend_api_key
   RESEND_FROM_EMAIL=reports@yourdomain.com
   ```

### 4. Render (Backend API)
1. Push your repo to GitHub.
2. In Render Dashboard → **New → Blueprint** (uses `render.yaml`) or **New → Web Service**:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
3. Set environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `FRONTEND_URL=https://<your-vercel-app>.vercel.app` (comma-separated if multiple origins)
   - `PUBLIC_APP_URL=https://<your-vercel-app>.vercel.app`
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `GEMINI_API_KEY=<your-gemini-api-key>`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `EMAIL_PROVIDER=gmail` (or `resend` once a domain is verified)
   - `GMAIL_USER=<your-gmail-address>` (when `EMAIL_PROVIDER=gmail`)
   - `GMAIL_APP_PASSWORD=<your-16-char-app-password>` (when `EMAIL_PROVIDER=gmail`)
   - `RESEND_API_KEY=<your-resend-api-key>` (when `EMAIL_PROVIDER=resend`)
   - `RESEND_FROM_EMAIL=<your-verified-sender-email>` (when `EMAIL_PROVIDER=resend`)
   - `DAILY_LLM_BUDGET_USD=5`
4. Verify live health endpoint: `https://<your-render-service>.onrender.com/api/v1/health` returns `"database": "connected"`.

### 5. Vercel (Frontend SPA)
1. In Vercel Dashboard → **Add New Project** → import the GitHub repo.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`
4. Deploy! `frontend/vercel.json` ensures refreshing `/calculator`, `/results`, and `/report/:reportId` serves `index.html` cleanly with security headers.

### 6. GitHub Actions CI
- Pushing to `main`/`master` or opening a PR automatically runs `.github/workflows/ci.yml` (`npm ci`, backend tests, backend module load check, frontend tests, and frontend production build). No real API secrets are required for CI.

### 7. Screenshots & Demo Video
- Capture real screenshots of `/`, `/calculator`, `/results`, and `/report/:reportId` and link a real demo video **after** live deployment. *(None are fabricated or linked yet.)*
