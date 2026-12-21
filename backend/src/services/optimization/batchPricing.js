/**
 * TokenWise — Optimization Strategy C: Batch Pricing
 *
 * Calculates deterministic savings on batch-eligible asynchronous requests only.
 *
 * STRICT RULES:
 * - Uses official verified batch input/output prices only (`null` = unavailable, savings = 0).
 * - Keeps batch and real-time traffic separate.
 * - Conservative double-count prevention: applies batch discount ONLY to
 *   UNCACHED input tokens and OUTPUT tokens of batch-eligible requests.
 *   Already-cached input tokens do NOT receive a stacked batch discount.
 */

export const applyBatchPricing = ({
  buckets,
  batchEligiblePercentage,
  costBefore,
}) => {
  const safePct = Math.min(100, Math.max(0, Number(batchEligiblePercentage) || 0));

  if (safePct === 0 || costBefore <= 0) {
    return {
      strategy: "batch_pricing",
      label: "Batch Pricing",
      applied: false,
      eligibleTrafficPercentage: safePct,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      batchShare: 0,
      reason:
        safePct === 0
          ? "Batch-eligible percentage is 0%, so all requests run at real-time pricing."
          : "No billable cost remains before batch pricing.",
      assumptions: [
        "Real-time interactive requests remain on standard synchronous endpoints.",
      ],
      tradeOffs: "None when disabled.",
      limitations:
        "Batch discounts only apply when official asynchronous Batch API pricing is verified.",
      evidenceStatus: "official_pricing",
      needsVerification: false,
      pricingSourceUrl: buckets[0]?.model?.pricingSourceUrl || null,
      bucketDetails: [],
      nextBuckets: buckets.map((b) => ({
        ...b,
        batchShareApplied: 0,
      })),
    };
  }

  const batchShare = safePct / 100;
  let totalSavings = 0;
  let skippedModels = [];
  const bucketDetails = [];

  const nextBuckets = buckets.map((bucket) => {
    const model = bucket.model;
    const hasVerifiedBatch =
      typeof model.batchInputPricePerMillionTokens === "number" &&
      Number.isFinite(model.batchInputPricePerMillionTokens) &&
      typeof model.batchOutputPricePerMillionTokens === "number" &&
      Number.isFinite(model.batchOutputPricePerMillionTokens) &&
      model.batchInputPricePerMillionTokens <= model.inputPricePerMillionTokens &&
      model.batchOutputPricePerMillionTokens <= model.outputPricePerMillionTokens;

    if (!hasVerifiedBatch) {
      skippedModels.push(model.displayName);
      return {
        ...bucket,
        batchShareApplied: 0,
      };
    }

    const uncachedInputTokens = bucket.uncachedInputTokens ?? bucket.inputTokens;
    const batchUncachedInputTokens = uncachedInputTokens * batchShare;
    const batchOutputTokens = bucket.outputTokens * batchShare;

    const inputSavings =
      (batchUncachedInputTokens / 1_000_000) *
      (model.inputPricePerMillionTokens - model.batchInputPricePerMillionTokens);
    const outputSavings =
      (batchOutputTokens / 1_000_000) *
      (model.outputPricePerMillionTokens - model.batchOutputPricePerMillionTokens);

    const bucketSavings = inputSavings + outputSavings;
    totalSavings += bucketSavings;

    bucketDetails.push({
      bucket: bucket.id,
      modelId: model.modelId,
      displayName: model.displayName,
      batchEligibleRequests: bucket.requests * batchShare,
      batchUncachedInputTokens,
      batchOutputTokens,
      inputSavings,
      outputSavings,
      savings: bucketSavings,
      pricingSourceUrl: model.pricingSourceUrl,
    });

    return {
      ...bucket,
      batchShareApplied: batchShare,
    };
  });

  const savings = Math.min(costBefore, Math.max(0, totalSavings));
  const costAfter = Math.max(0, costBefore - savings);
  const uniqueSkipped = [...new Set(skippedModels)];

  return {
    strategy: "batch_pricing",
    label: "Batch Pricing",
    applied: savings > 0,
    eligibleTrafficPercentage: safePct,
    batchShare,
    costBefore,
    savings,
    costAfter,
    reason:
      savings > 0
        ? `Moves ${safePct}% of eligible requests to official async Batch API pricing (applied strictly to uncached input tokens and output tokens).${
            uniqueSkipped.length > 0
              ? ` Skipped for ${uniqueSkipped.join(", ")} (no official batch pricing available).`
              : ""
          }`
        : `Official batch pricing is unavailable for active model(s): ${uniqueSkipped.join(", ") || "selected model"}.`,
    assumptions: [
      `${safePct}% of requests can tolerate asynchronous completion (commonly up to 24 hours).`,
      "To prevent double-counting across providers, batch discounts are NOT stacked on top of already-cached input tokens.",
      "Remaining real-time requests continue to pay standard rates.",
    ],
    tradeOffs:
      "Higher latency: async batch jobs are unsuitable for interactive user-facing chat and typically target a 24-hour completion window.",
    limitations:
      "Some providers may offer additional cache+batch stacking; TokenWise omits stacking deliberately for conservative, non-overlapping estimates.",
    evidenceStatus: "official_pricing",
    needsVerification: uniqueSkipped.length > 0,
    pricingSourceUrl: bucketDetails[0]?.pricingSourceUrl || buckets[0]?.model?.pricingSourceUrl || null,
    bucketDetails,
    nextBuckets,
  };
};
