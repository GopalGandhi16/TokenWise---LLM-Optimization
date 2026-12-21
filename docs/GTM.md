# TokenWise — Go-To-Market (GTM) Plan

> **Note:** This is a practical launch strategy plan — **not** a record of completed sales, traction, or customer conversations.

---

## 1. Target Audience (ICP)

- **Seed–Series B engineering teams** spending roughly $500–$20,000/month on OpenAI, Anthropic, Google Gemini, Mistral, or DeepSeek APIs.
- **Technical founders, CTOs, and AI/Platform engineers** who need defensible, audit-ready cost reduction numbers before migrating models or enabling caching/batching.

## 2. Core Value Proposition

> **"Know your real LLM API bill—and where you can safely cut it—without trusting AI guesswork."**

Key differentiators:
- Pure deterministic cost math grounded in verified official provider pricing URLs.
- Zero double-counting sequential optimization waterfall.
- Interactive What-If Simulator before changing production code.
- Instant shareable public reports (no login wall required to view savings).

## 3. Initial Distribution Channels

1. **Developer Communities:** Share transparent pricing breakdowns (e.g., cached vs batch stacking pitfalls, hidden reasoning token billing) on GitHub, Reddit (`r/LocalLLaMA`, `r/OpenAI`, `r/LLMDevs`), Indie Hackers, and LinkedIn with a direct link to `/calculator`.
2. **Product-Led Sharing Loop:** Every saved report generates a clean `/report/:reportId` URL suitable for pasting into Slack or engineering RFCs — exposing TokenWise naturally to teammates and engineering managers.
3. **Lightweight Content SEO:** Static guides comparing real token math across GPT-4.1, Claude Sonnet 4, Gemini 4 / 3.8 Flash, and Mistral Large.

## 4. Launch Checklist (Before Public Promotion)

- Rotate any exposed credentials in `.env.example`.
- Deploy live Vercel + Render + MongoDB Atlas stack and verify `/api/v1/health`.
- Verify a custom sending domain in Resend (`RESEND_FROM_EMAIL`).
- Test full end-to-end journey on live URLs and capture real screenshots.
- Replace placeholder analytics with privacy-friendly traffic tracking and log genuine user feedback in `docs/CUSTOMER_CONVERSATIONS.md`.
