# TokenWise — Official Pricing Sources

**Verification Date:** `2026-12-20`  
**Currency:** `USD` (per `1,000,000` tokens)  
**Catalogue File:** `backend/src/data/model-pricing/modelPricing.js`

---

## Pricing Rules Enforced in Code

1. Primary sources are **official provider pricing pages**.
2. Unavailable prices (e.g., no batch API, unverified cache read rate) are stored as **`null`**, never `0`.
3. Models without verified first-party API pricing (open-weights Meta Llama) or retired aliases (legacy DeepSeek) are flagged **`supported: false`** and excluded from cost totals.
4. No cross-currency mixing is performed; all supported entries are strictly `USD`.
5. Batch discounts are **never** applied unless official batch pricing is present for both input and output tokens.
6. Frontend-supplied pricing fields are **never** accepted or trusted.

---

## Supported Models

### OpenAI — <https://openai.com/api/pricing/>

| Model ID | Display Name | Std Input | Std Output | Cached Input | Batch Input | Batch Output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `gpt-4.1` | GPT-4.1 | $2.00 | $8.00 | $0.50 | $1.00 | $4.00 | Snapshot `gpt-4.1-2025-04-14`. Batch API = 50% off (async 24h). |
| `gpt-4.1-mini` | GPT-4.1 mini | $0.40 | $1.60 | $0.10 | $0.20 | $0.80 | Snapshot `gpt-4.1-mini-2025-04-14`. |
| `gpt-4.1-nano` | GPT-4.1 nano | $0.10 | $0.40 | $0.025 | $0.05 | $0.20 | Snapshot `gpt-4.1-nano-2025-04-14`. |
| `o3-mini` | o3-mini | $1.10 | $4.40 | $0.55 | $0.55 | $2.20 | Internal reasoning tokens billed as output tokens. |
| `gpt-4o-2024-08-06` | GPT-4o (2024-08-06) | $2.50 | $10.00 | $1.25 | $1.25 | $5.00 | Pinned snapshot `gpt-4o-2024-08-06`. |

### Anthropic — <https://www.anthropic.com/pricing>

| Model ID | Display Name | Std Input | Std Output | Cached Input | Batch Input | Batch Output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `claude-sonnet-4-20250514` | Claude Sonnet 4 | $3.00 | $15.00 | $0.30 | $1.50 | $7.50 | ≤200K context tier. Cache write surcharges (1.25×/2.0×) excluded from steady-state read savings. |
| `claude-3-7-sonnet-20250219` | Claude 3.7 Sonnet | $3.00 | $15.00 | $0.30 | $1.50 | $7.50 | ≤200K context tier. Thinking tokens billed as output. |
| `claude-3-5-haiku-20241022` | Claude 3.5 Haiku | $0.80 | $4.00 | $0.08 | $0.40 | $2.00 | Cache write ($1.00/1M) excluded from steady-state read savings. |

### Google — <https://ai.google.dev/gemini-api/docs/pricing>

| Model ID | Display Name | Std Input | Std Output | Cached Input | Batch Input | Batch Output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `gemini-4-carbon` | Gemini 4 Carbon | $4.00 | $20.00 | $0.20 | $2.00 | $10.00 | Implicit caching ≥4,096 tokens. Cache write billing (1.25×) announced for Jan 12, 2027. |
| `gemini-4-neon` | Gemini 4 Neon | $3.00 | $15.00 | `null` | $1.50 | $7.50 | Model-specific cache read price not individually confirmed → disabled conservatively. |
| `gemini-4-hydrogen` | Gemini 4 Hydrogen | $1.50 | $7.50 | `null` | $0.75 | $3.75 | Model-specific cache read price not individually confirmed → disabled conservatively. |
| `gemini-3.8-flash` | Gemini 3.8 Flash | $0.75 | $3.75 | $0.075 | $0.375 | $1.875 | **Intro rate through 2026-12-31.** Scheduled standard rate from 2027-01-01: $1.50/$7.50 (cache $0.15, batch $0.75/$3.75). |
| `gemini-3.5-flash-lite` | Gemini 3.5 Flash-Lite | $0.30 | $2.50 | $0.03 | $0.15 | $1.25 | Context cache storage fee ($1.00/1M/hr) excluded. |

### Mistral — <https://docs.mistral.ai/getting-started/pricing/>

| Model ID | Display Name | Std Input | Std Output | Cached Input | Batch Input | Batch Output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `mistral-large-latest` | Mistral Large | $0.70 | $2.10 | $0.07 | $0.35 | $1.05 | Global endpoint (Mistral Large 4). EU regional uplift (~10%) not modeled. |
| `mistral-small-latest` | Mistral Small | $0.15 | $0.60 | `null` | $0.075 | $0.30 | Cached input rate unconfirmed on primary table → disabled conservatively. |
| `codestral-latest` | Codestral | $0.30 | $0.90 | `null` | $0.15 | $0.45 | Cached input rate unconfirmed on primary table → disabled conservatively. |

### DeepSeek — <https://api-docs.deepseek.com/quick_start/pricing>

| Model ID | Display Name | Std Input | Std Output | Cached Input | Batch Input | Batch Output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `deepseek-flash` | DeepSeek Flash | $0.30 | $1.20 | $0.006 | `null` | `null` | Uses official **PEAK** rates conservatively (off-peak is 50% cheaper). No separate async Batch API. |

---

## Unsupported / Excluded Models

| Model ID | Provider | Reason | Source |
| --- | --- | --- | --- |
| `meta-llama/Llama-4-Maverick-17B-128E-Instruct` | Meta | Open-weights; no single official first-party API price (third-party hosts vary). | <https://www.llama.com/> |
| `meta-llama/Llama-4-Scout-17B-16E-Instruct` | Meta | Open-weights; no single official first-party API price. | <https://www.llama.com/> |
| `meta-llama/Llama-3.3-70B-Instruct` | Meta | Open-weights; no single official first-party API price. | <https://www.llama.com/> |
| `deepseek-chat` | DeepSeek | Officially retired on July 24, 2026. | <https://api-docs.deepseek.com/quick_start/pricing> |
| `deepseek-reasoner` | DeepSeek | Officially retired on July 24, 2026. | <https://api-docs.deepseek.com/quick_start/pricing> |

---

## Key Pricing Assumptions & Limitations

1. **Steady-state prompt caching:** Cache read rates are applied to the eligible cached percentage. First-time cache write premiums (Anthropic/Google) and hourly cache storage fees (Google) are excluded.
2. **No cache + batch stacking:** TokenWise applies batch discounts only to uncached input tokens and output tokens to avoid unverified double-discounting across providers.
3. **Reasoning / thinking tokens:** Models such as `o3-mini`, `claude-3-7-sonnet-20250219`, and `gemini-4-carbon` bill internal reasoning tokens as output tokens. Actual bills may exceed estimates based only on visible output lengths.
4. **Meterline Committed-Capacity Discount (20% default):** Treated strictly as a **configurable product assumption scenario**, never as an official provider discount.
