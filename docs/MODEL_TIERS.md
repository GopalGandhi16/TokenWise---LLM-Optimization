# TokenWise — Model Tiers & Suitability Assumptions

This document explains how TokenWise groups supported models into tiers for **Model Downgrade** and **Smart Model Routing** — and discloses quality evidence limitations honestly.

---

## Tier Definitions

| Tier | Typical Use Cases | Supported Quality Requirements |
| --- | --- | --- |
| `flagship` | Complex instruction following, coding, general high-accuracy assistants | `critical`, `high`, `balanced`, `economy` (provider-dependent; see table below) |
| `reasoning` | Multi-step logic, math, deep engineering analysis | `critical`, `high`, `balanced`, `economy` |
| `balanced` | Everyday chat, summarization, RAG Q&A, mid-tier coding | `high`, `balanced`, `economy` (or `balanced`/`economy` for lighter models) |
| `economy` | High-throughput classification, extraction, routing, simple digests | `balanced`, `economy` |

---

## Per-Model Tier Mapping (`modelPricing.js`)

| Model ID | Provider | Tier | Eligible Quality Tiers | Evidence Status |
| --- | --- | --- | --- | --- |
| `gpt-4.1` | OpenAI | `flagship` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gpt-4.1-mini` | OpenAI | `balanced` | `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gpt-4.1-nano` | OpenAI | `economy` | `balanced`, `economy` | `provider_positioning_only` |
| `o3-mini` | OpenAI | `reasoning` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gpt-4o-2024-08-06` | OpenAI | `flagship` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `claude-sonnet-4-20250514` | Anthropic | `flagship` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `claude-3-7-sonnet-20250219` | Anthropic | `reasoning` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `claude-3-5-haiku-20241022` | Anthropic | `balanced` | `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gemini-4-carbon` | Google | `reasoning` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gemini-4-neon` | Google | `flagship` | `critical`, `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gemini-4-hydrogen` | Google | `balanced` | `high`, `balanced`, `economy` | `provider_positioning_only` |
| `gemini-3.8-flash` | Google | `balanced` | `balanced`, `economy` | `provider_positioning_only` |
| `gemini-3.5-flash-lite` | Google | `economy` | `balanced`, `economy` | `provider_positioning_only` |
| `mistral-large-latest` | Mistral | `flagship` | `high`, `balanced`, `economy` | `provider_positioning_only` |
| `mistral-small-latest` | Mistral | `economy` | `balanced`, `economy` | `provider_positioning_only` |
| `codestral-latest` | Mistral | `balanced` | `balanced`, `economy` | `provider_positioning_only` |
| `deepseek-flash` | DeepSeek | `economy` | `balanced`, `economy` | `provider_positioning_only` |

Meta Llama models (`meta-llama/*`) and retired DeepSeek aliases (`deepseek-chat`, `deepseek-reasoner`) are excluded from optimization recommendations because verified first-party API pricing is unavailable.

---

## Default Traffic Allocation Assumptions

| Quality Requirement | Model Downgrade Default Share | Smart Model Routing Default Share (of **Remaining** Pool) |
| --- | ---: | ---: |
| `critical` | 0% | 0% |
| `high` | 25% | 20% |
| `balanced` | 50% | 35% |
| `economy` | 75% | 50% |

*Because Smart Model Routing only acts on the remaining `(100% - Downgrade%)` traffic pool, combined moved traffic never exceeds 100%.*

---

## Important Quality Evidence Disclaimer

- TokenWise **does not bundle independent benchmark datasets** (e.g., MMLU, SWE-bench, GPQA scores) and **never fabricates confidence scores or benchmark proof**.
- All downgrade and routing recommendations carry `evidenceStatus: "unverified"` and `needsVerification: true`.
- Always run your own prompt evaluation suite before migrating production traffic—especially for `high` or `critical` workloads.
