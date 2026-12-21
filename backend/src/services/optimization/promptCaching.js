/**
 * TokenWise — Optimization Strategy B: Prompt Caching
 *
 * Calculates deterministic savings on eligible repeated INPUT tokens ONLY.
 *
 * STRICT RULES:
 * - Uses official verified `cachedInputPricePerMillionTokens` only.
 * - If a model has no verified cached input price (`null`), savings = 0.
 * - NEVER applies caching discounts to output tokens.
 * - Handles 0% cache eligibility cleanly.
 */

export const applyPromptCaching = ({
  buckets,
  cacheablePromptPercentage,
  costBefore,
}) => {
  const safePct = Math.min(100, Math.max(0, Number(cacheablePromptPercentage) || 0));

  if (safePct === 0 || costBefore <= 0) {
    return {
      strategy: "prompt_caching",
      label: "Prompt Caching",
      applied: false,
      eligibleTrafficPercentage: safePct,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      cachedInputTokensTotal: 0,
      reason:
        safePct === 0
          ? "Cacheable prompt percentage is 0%, so no repeated input tokens are eligible."
          : "No billable cost remains before prompt caching.",
      assumptions: [
        "Only repeated prompt prefixes (system instructions, shared documents, few-shot examples) are eligible for caching.",
      ],
      tradeOffs: "None when disabled.",
      limitations:
        "Cache write surcharges (e.g., Anthropic 1.25×/2.0× write fee) and hourly cache storage fees (e.g., Google context caching) are not deducted from steady-state read savings.",
      evidenceStatus: "official_pricing",
      needsVerification: false,
      pricingSourceUrl: buckets[0]?.model?.pricingSourceUrl || null,
      bucketDetails: [],
      nextBuckets: buckets.map((b) => ({
        ...b,
        cachedInputTokens: 0,
        uncachedInputTokens: b.inputTokens,
        cachingApplied: false,
      })),
    };
  }

  let totalSavings = 0;
  let totalCachedTokens = 0;
  let skippedModels = [];
  const bucketDetails = [];

  const nextBuckets = buckets.map((bucket) => {
    const model = bucket.model;
    const hasVerifiedCachePrice =
      typeof model.cachedInputPricePerMillionTokens === "number" &&
      Number.isFinite(model.cachedInputPricePerMillionTokens) &&
      model.cachedInputPricePerMillionTokens >= 0 &&
      model.cachedInputPricePerMillionTokens < model.inputPricePerMillionTokens;

    if (!hasVerifiedCachePrice || bucket.inputTokens <= 0) {
      if (bucket.inputTokens > 0 && !hasVerifiedCachePrice) {
        skippedModels.push(model.displayName);
      }
      return {
        ...bucket,
        cachedInputTokens: 0,
        uncachedInputTokens: bucket.inputTokens,
        cachingApplied: false,
      };
    }

    const cachedInputTokens = bucket.inputTokens * (safePct / 100);
    const uncachedInputTokens = bucket.inputTokens - cachedInputTokens;
    const priceDelta =
      model.inputPricePerMillionTokens - model.cachedInputPricePerMillionTokens;
    const bucketSavings = (cachedInputTokens / 1_000_000) * priceDelta;

    totalSavings += bucketSavings;
    totalCachedTokens += cachedInputTokens;
    bucketDetails.push({
      bucket: bucket.id,
      modelId: model.modelId,
      displayName: model.displayName,
      cachedInputTokens,
      standardInputPrice: model.inputPricePerMillionTokens,
      cachedInputPrice: model.cachedInputPricePerMillionTokens,
      savings: bucketSavings,
      pricingSourceUrl: model.pricingSourceUrl,
    });

    return {
      ...bucket,
      cachedInputTokens,
      uncachedInputTokens,
      cachingApplied: true,
    };
  });

  const savings = Math.min(costBefore, Math.max(0, totalSavings));
  const costAfter = Math.max(0, costBefore - savings);
  const uniqueSkipped = [...new Set(skippedModels)];

  return {
    strategy: "prompt_caching",
    label: "Prompt Caching",
    applied: savings > 0,
    eligibleTrafficPercentage: safePct,
    costBefore,
    savings,
    costAfter,
    cachedInputTokensTotal: totalCachedTokens,
    reason:
      savings > 0
        ? `Applies verified cached-input read pricing to ${safePct}% of eligible input tokens (${Math.round(totalCachedTokens).toLocaleString("en-US")} tokens/month). Output tokens are never discounted.${
            uniqueSkipped.length > 0
              ? ` Skipped for ${uniqueSkipped.join(", ")} (no verified cached-input price).`
              : ""
          }`
        : `No verified cached-input pricing available for active model(s): ${uniqueSkipped.join(", ") || "selected model"}.`,
    assumptions: [
      `${safePct}% of input tokens represent cache-hit reads (shared system prompts or repeated context).`,
      "Output tokens remain at full standard (or batch) pricing and never receive caching discounts.",
      "Cached input tokens are tracked separately so Batch Pricing does not double-discount them.",
    ],
    tradeOffs:
      "First request writing a prefix incurs full or slightly elevated write pricing before subsequent requests benefit from cache reads.",
    limitations:
      "Cache write surcharges, minimum prefix token thresholds (e.g., 4,096 tokens on Gemini 4), and TTL storage fees are excluded from this steady-state estimate.",
    evidenceStatus: "official_pricing",
    needsVerification: uniqueSkipped.length > 0,
    pricingSourceUrl: bucketDetails[0]?.pricingSourceUrl || buckets[0]?.model?.pricingSourceUrl || null,
    bucketDetails,
    nextBuckets,
  };
};
