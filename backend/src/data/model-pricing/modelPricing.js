/**
 * TokenWise — Centralized Model Pricing Catalogue
 *
 * Official provider pricing verified on 2026-12-20.
 * All prices are in USD per 1,000,000 (1M) tokens.
 *
 * STRICT PRICING RULES:
 * 1. Only verified official provider pricing is entered as numeric values.
 * 2. Unavailable prices (e.g., no batch API, unverified cache read rate) are strictly `null` — NEVER `0`.
 * 3. Models without verified first-party API pricing (open-weights Meta Llama) or retired models
 *    (legacy DeepSeek aliases) are marked `supported: false` so calculations fail safely instead of guessing.
 * 4. Quality suitability evidence is NEVER fabricated; unbenchmarked comparisons are marked accordingly.
 */

export const PRICING_CURRENCY = "USD";
export const PRICING_VERIFIED_DATE = "2026-12-20";

export const MODEL_PRICING = {
  // ---------------------------------------------------------------------------
  // OpenAI — Source: https://openai.com/api/pricing/
  // ---------------------------------------------------------------------------
  "gpt-4.1": {
    provider: "OpenAI",
    providerId: "openai",
    modelId: "gpt-4.1",
    displayName: "GPT-4.1",
    tier: "flagship",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 2.0,
    outputPricePerMillionTokens: 8.0,
    cachedInputPricePerMillionTokens: 0.5,
    batchInputPricePerMillionTokens: 1.0,
    batchOutputPricePerMillionTokens: 4.0,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Standard snapshot gpt-4.1-2025-04-14. Cached input rate applies to automatic prompt cache hits (75% off standard input). Batch API offers 50% off standard input/output for async 24h jobs.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by OpenAI as a flagship long-context instruction and coding model. Independent task-specific benchmarks are not bundled in TokenWise.",
      benchmarkSourceUrl: null,
    },
  },
  "gpt-4.1-mini": {
    provider: "OpenAI",
    providerId: "openai",
    modelId: "gpt-4.1-mini",
    displayName: "GPT-4.1 mini",
    tier: "balanced",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.4,
    outputPricePerMillionTokens: 1.6,
    cachedInputPricePerMillionTokens: 0.1,
    batchInputPricePerMillionTokens: 0.2,
    batchOutputPricePerMillionTokens: 0.8,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Standard snapshot gpt-4.1-mini-2025-04-14. Cached input is $0.10/1M (75% off). Batch API offers 50% off standard input/output for async 24h jobs.",
    qualityProfile: {
      supportedTiers: ["high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by OpenAI as a smaller, lower-cost variant of GPT-4.1. Evaluate output accuracy on your own prompts before migrating high-stakes traffic.",
      benchmarkSourceUrl: null,
    },
  },
  "gpt-4.1-nano": {
    provider: "OpenAI",
    providerId: "openai",
    modelId: "gpt-4.1-nano",
    displayName: "GPT-4.1 nano",
    tier: "economy",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.1,
    outputPricePerMillionTokens: 0.4,
    cachedInputPricePerMillionTokens: 0.025,
    batchInputPricePerMillionTokens: 0.05,
    batchOutputPricePerMillionTokens: 0.2,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Standard snapshot gpt-4.1-nano-2025-04-14. Cached input is $0.025/1M (75% off). Batch API offers 50% off standard input/output for async 24h jobs.",
    qualityProfile: {
      supportedTiers: ["balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by OpenAI for lightweight classification, extraction, and routing. Not verified as equivalent to flagship models on complex reasoning.",
      benchmarkSourceUrl: null,
    },
  },
  "o3-mini": {
    provider: "OpenAI",
    providerId: "openai",
    modelId: "o3-mini",
    displayName: "o3-mini",
    tier: "reasoning",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 1.1,
    outputPricePerMillionTokens: 4.4,
    cachedInputPricePerMillionTokens: 0.55,
    batchInputPricePerMillionTokens: 0.55,
    batchOutputPricePerMillionTokens: 2.2,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Standard snapshot o3-mini-2025-01-31. Internal reasoning tokens are billed at the output token rate; actual spend may exceed visible output token counts. Cached input and Batch API are both 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by OpenAI for reasoning, math, and coding. Always account for hidden reasoning tokens billed as output.",
      benchmarkSourceUrl: null,
    },
  },
  "gpt-4o-2024-08-06": {
    provider: "OpenAI",
    providerId: "openai",
    modelId: "gpt-4o-2024-08-06",
    displayName: "GPT-4o (2024-08-06)",
    tier: "flagship",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 2.5,
    outputPricePerMillionTokens: 10.0,
    cachedInputPricePerMillionTokens: 1.25,
    batchInputPricePerMillionTokens: 1.25,
    batchOutputPricePerMillionTokens: 5.0,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Pinned snapshot gpt-4o-2024-08-06. Cached input is $1.25/1M (50% off). Batch API offers 50% off standard input/output for async 24h jobs.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by OpenAI as a multimodal flagship snapshot supporting structured outputs. Validate newer replacements on your own eval set.",
      benchmarkSourceUrl: null,
    },
  },

  // ---------------------------------------------------------------------------
  // Anthropic — Source: https://www.anthropic.com/pricing
  // ---------------------------------------------------------------------------
  "claude-sonnet-4-20250514": {
    provider: "Anthropic",
    providerId: "anthropic",
    modelId: "claude-sonnet-4-20250514",
    displayName: "Claude Sonnet 4",
    tier: "flagship",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 3.0,
    outputPricePerMillionTokens: 15.0,
    cachedInputPricePerMillionTokens: 0.3,
    batchInputPricePerMillionTokens: 1.5,
    batchOutputPricePerMillionTokens: 7.5,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://www.anthropic.com/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Standard ≤200K context tier. Prompts >200K tokens incur higher long-context rates ($6.00 input / $22.50 output). Cache read is 0.1× base input ($0.30/1M); cache writes carry a surcharge (1.25× for 5m TTL, 2.0× for 1h TTL) not modeled in baseline cache savings. Batch API offers 50% off.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Anthropic for complex reasoning, coding, and agentic workflows. Run your own eval suite before replacing with lower-tier models.",
      benchmarkSourceUrl: null,
    },
  },
  "claude-3-7-sonnet-20250219": {
    provider: "Anthropic",
    providerId: "anthropic",
    modelId: "claude-3-7-sonnet-20250219",
    displayName: "Claude 3.7 Sonnet",
    tier: "reasoning",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 3.0,
    outputPricePerMillionTokens: 15.0,
    cachedInputPricePerMillionTokens: 0.3,
    batchInputPricePerMillionTokens: 1.5,
    batchOutputPricePerMillionTokens: 7.5,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://www.anthropic.com/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Standard ≤200K context tier. Cache read is 0.1× base input ($0.30/1M); cache writes incur a 1.25×/2.0× surcharge not included in steady-state cache read savings. Batch API offers 50% off.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Anthropic for extended step-by-step reasoning and coding. Extended thinking tokens are billed as output tokens.",
      benchmarkSourceUrl: null,
    },
  },
  "claude-3-5-haiku-20241022": {
    provider: "Anthropic",
    providerId: "anthropic",
    modelId: "claude-3-5-haiku-20241022",
    displayName: "Claude 3.5 Haiku",
    tier: "balanced",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.8,
    outputPricePerMillionTokens: 4.0,
    cachedInputPricePerMillionTokens: 0.08,
    batchInputPricePerMillionTokens: 0.4,
    batchOutputPricePerMillionTokens: 2.0,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://www.anthropic.com/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Cache read is $0.08/1M (90% off base input); cache write is $1.00/1M (not deducted from steady-state cache read estimates). Batch API offers 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Anthropic for fast chat and high-throughput workloads. Quality equivalence to Sonnet is not guaranteed without workload testing.",
      benchmarkSourceUrl: null,
    },
  },

  // ---------------------------------------------------------------------------
  // Google — Source: https://ai.google.dev/gemini-api/docs/pricing
  // ---------------------------------------------------------------------------
  "gemini-4-carbon": {
    provider: "Google",
    providerId: "google",
    modelId: "gemini-4-carbon",
    displayName: "Gemini 4 Carbon",
    tier: "reasoning",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 4.0,
    outputPricePerMillionTokens: 20.0,
    cachedInputPricePerMillionTokens: 0.2,
    batchInputPricePerMillionTokens: 2.0,
    batchOutputPricePerMillionTokens: 10.0,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Output rate includes internal thinking tokens. Implicit context caching triggers on shared prefixes ≥4,096 tokens at $0.20/1M (95% off). Note: Google announced cache writes on Gemini 4 models will bill at 1.25× input starting Jan 12, 2027. Batch API offers 50% off.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Google for deep reasoning and complex engineering. Verify task quality before routing or downgrading.",
      benchmarkSourceUrl: null,
    },
  },
  "gemini-4-neon": {
    provider: "Google",
    providerId: "google",
    modelId: "gemini-4-neon",
    displayName: "Gemini 4 Neon",
    tier: "flagship",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 3.0,
    outputPricePerMillionTokens: 15.0,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: 1.5,
    batchOutputPricePerMillionTokens: 7.5,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Output rate includes internal thinking tokens. Model-specific cached input read price was not individually verified on the primary pricing table, so caching savings are disabled conservatively (`null`). Batch API offers 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["critical", "high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Google as a frontier engineering and science model. No bundled independent benchmark comparison.",
      benchmarkSourceUrl: null,
    },
  },
  "gemini-4-hydrogen": {
    provider: "Google",
    providerId: "google",
    modelId: "gemini-4-hydrogen",
    displayName: "Gemini 4 Hydrogen",
    tier: "balanced",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 1.5,
    outputPricePerMillionTokens: 7.5,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: 0.75,
    batchOutputPricePerMillionTokens: 3.75,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Output rate includes internal thinking tokens. Model-specific cached input read price was not individually verified on the primary pricing table, so caching savings are disabled conservatively (`null`). Batch API offers 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Google for everyday coding and multimodal workloads. Evaluate before substituting for flagship models.",
      benchmarkSourceUrl: null,
    },
  },
  "gemini-3.8-flash": {
    provider: "Google",
    providerId: "google",
    modelId: "gemini-3.8-flash",
    displayName: "Gemini 3.8 Flash",
    tier: "balanced",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.75,
    outputPricePerMillionTokens: 3.75,
    cachedInputPricePerMillionTokens: 0.075,
    batchInputPricePerMillionTokens: 0.375,
    batchOutputPricePerMillionTokens: 1.875,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Introductory paid-tier pricing valid through December 31, 2026 ($0.75/$3.75). Google's scheduled standard rate shifts to $1.50 input / $7.50 output starting January 1, 2027 (cache read $0.15, batch $0.75/$3.75). Cache storage fee ($0.50/1M tokens/hour intro) is not modeled.",
    qualityProfile: {
      supportedTiers: ["balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Google for low-latency production workloads. Test against your quality threshold before migration.",
      benchmarkSourceUrl: null,
    },
  },
  "gemini-3.5-flash-lite": {
    provider: "Google",
    providerId: "google",
    modelId: "gemini-3.5-flash-lite",
    displayName: "Gemini 3.5 Flash-Lite",
    tier: "economy",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 2.5,
    cachedInputPricePerMillionTokens: 0.03,
    batchInputPricePerMillionTokens: 0.15,
    batchOutputPricePerMillionTokens: 1.25,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Cache read is $0.03/1M; context cache storage fee ($1.00/1M tokens/hour) is excluded from per-request estimates. Batch API offers 50% off standard input/output rates.",
    qualityProfile: {
      supportedTiers: ["balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Google for lightweight classification, extraction, and high-throughput parsing. Not verified for mission-critical reasoning.",
      benchmarkSourceUrl: null,
    },
  },

  // ---------------------------------------------------------------------------
  // Mistral — Source: https://docs.mistral.ai/getting-started/pricing/
  // ---------------------------------------------------------------------------
  "mistral-large-latest": {
    provider: "Mistral",
    providerId: "mistral",
    modelId: "mistral-large-latest",
    displayName: "Mistral Large",
    tier: "flagship",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.7,
    outputPricePerMillionTokens: 2.1,
    cachedInputPricePerMillionTokens: 0.07,
    batchInputPricePerMillionTokens: 0.35,
    batchOutputPricePerMillionTokens: 1.05,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://docs.mistral.ai/getting-started/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Reflects global endpoint pricing for the mistral-large-latest alias (Mistral Large 4). Regional EU endpoints carry ~10% uplift. Batch API provides 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["high", "balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Mistral as a general-purpose flagship alias. Verify performance on your prompts before cross-provider migration.",
      benchmarkSourceUrl: null,
    },
  },
  "mistral-small-latest": {
    provider: "Mistral",
    providerId: "mistral",
    modelId: "mistral-small-latest",
    displayName: "Mistral Small",
    tier: "economy",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.15,
    outputPricePerMillionTokens: 0.6,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: 0.075,
    batchOutputPricePerMillionTokens: 0.3,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://docs.mistral.ai/getting-started/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Reflects global endpoint pricing for mistral-small-latest (Mistral Small 4). Cached input rate was not confirmed directly on the official pricing table (`null`). Batch API provides 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by Mistral for high-throughput, simpler prompts. Not verified as equivalent to flagship models.",
      benchmarkSourceUrl: null,
    },
  },
  "codestral-latest": {
    provider: "Mistral",
    providerId: "mistral",
    modelId: "codestral-latest",
    displayName: "Codestral",
    tier: "balanced",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 0.9,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: 0.15,
    batchOutputPricePerMillionTokens: 0.45,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://docs.mistral.ai/getting-started/pricing/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Reflects global endpoint pricing for codestral-latest. Cached input rate was not confirmed directly on the official pricing table (`null`). Batch API provides 50% off standard rates.",
    qualityProfile: {
      supportedTiers: ["balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Specialized by Mistral for code generation and FIM tasks. Not recommended as a general non-code replacement without evals.",
      benchmarkSourceUrl: null,
    },
  },

  // ---------------------------------------------------------------------------
  // Meta — Open-weights (No official Meta first-party token API pricing)
  // ---------------------------------------------------------------------------
  "meta-llama/Llama-4-Maverick-17B-128E-Instruct": {
    provider: "Meta",
    providerId: "meta",
    modelId: "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
    displayName: "Llama 4 Maverick (17B-128E)",
    tier: "flagship",
    supported: false,
    unsupportedReason:
      "Meta distributes Llama models as open-weights and does not publish a single official first-party per-token API price. Third-party host pricing (Bedrock, Together AI, OpenRouter, DeepInfra) varies significantly by provider and hardware.",
    inputPricePerMillionTokens: null,
    outputPricePerMillionTokens: null,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://www.llama.com/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Marked unsupported for deterministic billing calculations to avoid inventing a first-party Meta API rate.",
    qualityProfile: {
      supportedTiers: [],
      evidenceStatus: "unverified",
      evidenceSummary: "Excluded from pricing recommendations because no verified first-party API price exists.",
      benchmarkSourceUrl: null,
    },
  },
  "meta-llama/Llama-4-Scout-17B-16E-Instruct": {
    provider: "Meta",
    providerId: "meta",
    modelId: "meta-llama/Llama-4-Scout-17B-16E-Instruct",
    displayName: "Llama 4 Scout (17B-16E)",
    tier: "balanced",
    supported: false,
    unsupportedReason:
      "Meta distributes Llama models as open-weights and does not publish a single official first-party per-token API price. Pricing depends on your chosen cloud host or self-hosted GPU cluster.",
    inputPricePerMillionTokens: null,
    outputPricePerMillionTokens: null,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://www.llama.com/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Marked unsupported for deterministic billing calculations to avoid inventing a first-party Meta API rate.",
    qualityProfile: {
      supportedTiers: [],
      evidenceStatus: "unverified",
      evidenceSummary: "Excluded from pricing recommendations because no verified first-party API price exists.",
      benchmarkSourceUrl: null,
    },
  },
  "meta-llama/Llama-3.3-70B-Instruct": {
    provider: "Meta",
    providerId: "meta",
    modelId: "meta-llama/Llama-3.3-70B-Instruct",
    displayName: "Llama 3.3 70B Instruct",
    tier: "balanced",
    supported: false,
    unsupportedReason:
      "Meta distributes Llama models as open-weights and does not publish a single official first-party per-token API price. Pricing depends on your chosen cloud host or self-hosted GPU cluster.",
    inputPricePerMillionTokens: null,
    outputPricePerMillionTokens: null,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://www.llama.com/",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Marked unsupported for deterministic billing calculations to avoid inventing a first-party Meta API rate.",
    qualityProfile: {
      supportedTiers: [],
      evidenceStatus: "unverified",
      evidenceSummary: "Excluded from pricing recommendations because no verified first-party API price exists.",
      benchmarkSourceUrl: null,
    },
  },

  // ---------------------------------------------------------------------------
  // DeepSeek — Source: https://api-docs.deepseek.com/quick_start/pricing
  // ---------------------------------------------------------------------------
  "deepseek-chat": {
    provider: "DeepSeek",
    providerId: "deepseek",
    modelId: "deepseek-chat",
    displayName: "DeepSeek Chat (Retired)",
    tier: "balanced",
    supported: false,
    unsupportedReason:
      "DeepSeek officially retired the legacy `deepseek-chat` model alias on July 24, 2026. Switch to `deepseek-flash` or another supported model with active official pricing.",
    inputPricePerMillionTokens: null,
    outputPricePerMillionTokens: null,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes: "Retired July 24, 2026 per DeepSeek API documentation.",
    qualityProfile: {
      supportedTiers: [],
      evidenceStatus: "unverified",
      evidenceSummary: "Retired model alias; excluded from calculations and recommendations.",
      benchmarkSourceUrl: null,
    },
  },
  "deepseek-reasoner": {
    provider: "DeepSeek",
    providerId: "deepseek",
    modelId: "deepseek-reasoner",
    displayName: "DeepSeek Reasoner (Retired)",
    tier: "reasoning",
    supported: false,
    unsupportedReason:
      "DeepSeek officially retired the legacy `deepseek-reasoner` model alias on July 24, 2026. Use an active supported model with verified pricing instead.",
    inputPricePerMillionTokens: null,
    outputPricePerMillionTokens: null,
    cachedInputPricePerMillionTokens: null,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes: "Retired July 24, 2026 per DeepSeek API documentation.",
    qualityProfile: {
      supportedTiers: [],
      evidenceStatus: "unverified",
      evidenceSummary: "Retired model alias; excluded from calculations and recommendations.",
      benchmarkSourceUrl: null,
    },
  },
  "deepseek-flash": {
    provider: "DeepSeek",
    providerId: "deepseek",
    modelId: "deepseek-flash",
    displayName: "DeepSeek Flash",
    tier: "economy",
    supported: true,
    unsupportedReason: null,
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 1.2,
    cachedInputPricePerMillionTokens: 0.006,
    batchInputPricePerMillionTokens: null,
    batchOutputPricePerMillionTokens: null,
    currency: PRICING_CURRENCY,
    pricingSourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verifiedAt: PRICING_VERIFIED_DATE,
    pricingNotes:
      "Uses official PEAK rates conservatively ($0.30 input / $1.20 output / $0.006 cache hit). Off-peak rates (outside 01:00–04:00 and 06:00–10:00 UTC Mon–Fri) are 50% lower. DeepSeek does not publish a separate async Batch API rate, so batch pricing is `null`.",
    qualityProfile: {
      supportedTiers: ["balanced", "economy"],
      evidenceStatus: "provider_positioning_only",
      evidenceSummary:
        "Positioned by DeepSeek as a fast inference tier. Do not assume equivalence to flagship reasoning models without task-specific evaluation.",
      benchmarkSourceUrl: null,
    },
  },
};

export const MODEL_PRICING_LIST = Object.values(MODEL_PRICING);

export const getModelPricing = (modelId) => {
  if (typeof modelId !== "string") return null;
  const trimmed = modelId.trim();
  return MODEL_PRICING[trimmed] || null;
};

export const isModelPricingSupported = (modelId) => {
  const entry = getModelPricing(modelId);
  return Boolean(
    entry &&
      entry.supported === true &&
      typeof entry.inputPricePerMillionTokens === "number" &&
      Number.isFinite(entry.inputPricePerMillionTokens) &&
      entry.inputPricePerMillionTokens >= 0 &&
      typeof entry.outputPricePerMillionTokens === "number" &&
      Number.isFinite(entry.outputPricePerMillionTokens) &&
      entry.outputPricePerMillionTokens >= 0
  );
};

export const getSupportedPricingModels = () =>
  MODEL_PRICING_LIST.filter((entry) => isModelPricingSupported(entry.modelId));

export const getSupportedModelsByProvider = (providerId) =>
  getSupportedPricingModels().filter((entry) => entry.providerId === providerId);
