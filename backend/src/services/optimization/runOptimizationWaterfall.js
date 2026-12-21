/**
 * TokenWise — Sequential Optimization Waterfall Engine
 *
 * Applies the five optimization strategies in a strict, deterministic order
 * against REMAINING eligible traffic and tokens to eliminate double-counting:
 *
 *   0. Baseline (100% of requests on current model standard pricing)
 *   1. Model Downgrade (moves `downgradeShare` to cheaper verified model)
 *   2. Prompt Caching (discounts repeated INPUT tokens only on active buckets)
 *   3. Batch Pricing (discounts UNCAHCED input + output tokens of batch share)
 *   4. Smart Model Routing (routes a share of REMAINING primary-model traffic only)
 *   5. Meterline Committed-Capacity Discount (assumed scenario on remaining spend)
 *
 * Mathematical Invariants:
 *   - Every step satisfies: step.costAfter === step.costBefore - step.savings
 *   - Next step satisfies:   next.costBefore === prev.costAfter
 *   - Final cost >= 0
 *   - 0 <= totalSavings <= originalMonthlyCost
 *   - Identical inputs ALWAYS yield bit-for-bit identical outputs.
 */

import {
  getModelPricing,
  getSupportedPricingModels,
  isModelPricingSupported,
  PRICING_CURRENCY,
} from "../../data/model-pricing/modelPricing.js";
import { calculateBaseCost } from "../cost-engine/calculateBaseCost.js";
import { calculateEfficiencyScore } from "../cost-engine/calculateEfficiencyScore.js";
import { applyModelDowngrade } from "./modelDowngrade.js";
import { applyPromptCaching } from "./promptCaching.js";
import { applyBatchPricing } from "./batchPricing.js";
import { applySmartRouting } from "./smartModelRouting.js";
import {
  applyCommittedCapacityDiscount,
  DEFAULT_COMMITTED_CAPACITY_DISCOUNT_PCT,
} from "./committedCapacityDiscount.js";

export const OPTIMIZATION_ORDER = [
  "model_downgrade",
  "prompt_caching",
  "batch_pricing",
  "smart_model_routing",
  "committed_capacity_discount",
];

const getReferenceMinBlendedRate = ({
  qualityRequirement,
  monthlyInputTokens,
  monthlyOutputTokens,
  currency,
}) => {
  const totalTokens = monthlyInputTokens + monthlyOutputTokens;
  if (totalTokens <= 0) return 0;

  const eligibleModels = getSupportedPricingModels().filter(
    (m) =>
      m.currency === currency &&
      m.qualityProfile?.supportedTiers?.includes(qualityRequirement)
  );

  if (eligibleModels.length === 0) return 0;

  let minRate = Infinity;
  for (const model of eligibleModels) {
    const cost =
      (monthlyInputTokens / 1_000_000) * model.inputPricePerMillionTokens +
      (monthlyOutputTokens / 1_000_000) * model.outputPricePerMillionTokens;
    const blendedRate = (cost / totalTokens) * 1_000_000;
    if (blendedRate < minRate) {
      minRate = blendedRate;
    }
  }

  return Number.isFinite(minRate) ? minRate : 0;
};

/**
 * Runs the full deterministic cost + waterfall optimization pipeline for one workload.
 *
 * @param {object} workload - Validated workload record (NO frontend pricing trusted)
 * @param {object} [options] - Optional What-If simulator overrides
 */
export const runWorkloadOptimizationWaterfall = (workload, options = {}) => {
  const modelId = workload.model;
  const pricing = getModelPricing(modelId);

  if (!pricing) {
    return {
      supported: false,
      workloadName: workload.name,
      provider: workload.provider,
      model: modelId,
      errorCode: "UNSUPPORTED_MODEL",
      reason: `Model "${modelId}" is not in TokenWise's pricing catalogue.`,
    };
  }

  if (!isModelPricingSupported(modelId)) {
    return {
      supported: false,
      workloadName: workload.name,
      provider: pricing.provider,
      providerId: pricing.providerId,
      model: modelId,
      displayName: pricing.displayName,
      errorCode: "PRICING_UNAVAILABLE",
      reason:
        pricing.unsupportedReason ||
        `Verified pricing is unavailable for model "${modelId}".`,
      pricingSourceUrl: pricing.pricingSourceUrl,
      verifiedAt: pricing.verifiedAt,
    };
  }

  // Apply explicit What-If simulator overrides if provided, otherwise workload defaults
  const cacheablePromptPercentage =
    typeof options.cacheablePromptPercentage === "number" &&
    Number.isFinite(options.cacheablePromptPercentage)
      ? Math.min(100, Math.max(0, options.cacheablePromptPercentage))
      : workload.cacheablePromptPercentage ?? 0;

  const batchEligiblePercentage =
    typeof options.batchEligiblePercentage === "number" &&
    Number.isFinite(options.batchEligiblePercentage)
      ? Math.min(100, Math.max(0, options.batchEligiblePercentage))
      : workload.batchEligiblePercentage ?? 0;

  const hasRoutingOverride =
    typeof options.modelRoutingPercentage === "number" &&
    Number.isFinite(options.modelRoutingPercentage);

  const committedDiscountPercentage =
    typeof options.committedDiscountPercentage === "number" &&
    Number.isFinite(options.committedDiscountPercentage)
      ? Math.min(100, Math.max(0, options.committedDiscountPercentage))
      : DEFAULT_COMMITTED_CAPACITY_DISCOUNT_PCT;

  // Step 0: Deterministic Baseline Cost
  const baseline = calculateBaseCost({
    monthlyRequests: workload.monthlyRequests,
    avgInputTokens: workload.avgInputTokens,
    avgOutputTokens: workload.avgOutputTokens,
    inputPricePerMillionTokens: pricing.inputPricePerMillionTokens,
    outputPricePerMillionTokens: pricing.outputPricePerMillionTokens,
    currency: pricing.currency || PRICING_CURRENCY,
  });

  const originalMonthlyCost = baseline.totalCost;

  // Step 1: Model Downgrade
  const step1 = applyModelDowngrade({
    currentModel: pricing,
    qualityRequirement: workload.qualityRequirement,
    monthlyRequests: baseline.monthlyRequests,
    monthlyInputTokens: baseline.monthlyInputTokens,
    monthlyOutputTokens: baseline.monthlyOutputTokens,
    costBefore: originalMonthlyCost,
    downgradeEligiblePercentage: options.downgradeEligiblePercentage,
  });

  // Partition traffic into strictly disjoint buckets after Model Downgrade
  const downgradedShare = step1.downgradedShare || 0;
  const remainingPrimaryShare = Math.max(0, 1 - downgradedShare);

  const buckets = [];
  if (downgradedShare > 0 && step1.targetModel) {
    const downgradePricing = getModelPricing(step1.targetModel.modelId);
    buckets.push({
      id: "downgraded",
      model: downgradePricing,
      share: downgradedShare,
      requests: baseline.monthlyRequests * downgradedShare,
      inputTokens: baseline.monthlyInputTokens * downgradedShare,
      outputTokens: baseline.monthlyOutputTokens * downgradedShare,
    });
  }
  if (remainingPrimaryShare > 0) {
    buckets.push({
      id: "primary",
      model: pricing,
      share: remainingPrimaryShare,
      requests: baseline.monthlyRequests * remainingPrimaryShare,
      inputTokens: baseline.monthlyInputTokens * remainingPrimaryShare,
      outputTokens: baseline.monthlyOutputTokens * remainingPrimaryShare,
    });
  }

  // Step 2: Prompt Caching (eligible input tokens only, never output)
  const step2 = applyPromptCaching({
    buckets,
    cacheablePromptPercentage,
    costBefore: step1.costAfter,
  });

  // Step 3: Batch Pricing (uncached input + output tokens only; never stacks on cached tokens)
  const step3 = applyBatchPricing({
    buckets: step2.nextBuckets,
    batchEligiblePercentage,
    costBefore: step2.costAfter,
  });

  // Step 4: Smart Model Routing (strictly on remaining primary bucket NOT downgraded)
  const primaryBucketAfterCacheAndBatch = step3.nextBuckets.find(
    (b) => b.id === "primary"
  );

  const step4 = applySmartRouting({
    primaryBucket: primaryBucketAfterCacheAndBatch,
    downgradeModelId: step1.targetModel?.modelId || null,
    qualityRequirement: workload.qualityRequirement,
    costBefore: step3.costAfter,
    modelRoutingPercentage: hasRoutingOverride
      ? options.modelRoutingPercentage
      : undefined,
    isSimulatedOverride: hasRoutingOverride,
  });

  // Step 5: Meterline Committed-Capacity Discount (configurable product assumption)
  const step5 = applyCommittedCapacityDiscount({
    costBefore: step4.costAfter,
    committedDiscountPercentage,
  });

  // Collect waterfall steps (strip internal bucket tracking arrays from public response)
  const sanitizeStep = ({ nextBuckets: _nb, downgradedShare: _ds, batchShare: _bs, ...rest }) =>
    rest;

  const optimizationSteps = [
    sanitizeStep(step1),
    sanitizeStep(step2),
    sanitizeStep(step3),
    sanitizeStep(step4),
    sanitizeStep(step5),
  ];

  // Final cost reconciled strictly against waterfall end
  const finalMonthlyCost = Math.max(0, step5.costAfter);
  const totalSavings = Math.min(
    originalMonthlyCost,
    Math.max(0, originalMonthlyCost - finalMonthlyCost)
  );
  const savingsPercentage =
    originalMonthlyCost > 0 ? (totalSavings / originalMonthlyCost) * 100 : 0;

  // Deterministic Cost Efficiency Score
  const referenceMinBlendedRate = getReferenceMinBlendedRate({
    qualityRequirement: workload.qualityRequirement,
    monthlyInputTokens: baseline.monthlyInputTokens,
    monthlyOutputTokens: baseline.monthlyOutputTokens,
    currency: baseline.currency,
  });

  const supportsCaching =
    typeof pricing.cachedInputPricePerMillionTokens === "number" &&
    pricing.cachedInputPricePerMillionTokens < pricing.inputPricePerMillionTokens;

  const supportsBatch =
    typeof pricing.batchInputPricePerMillionTokens === "number" &&
    typeof pricing.batchOutputPricePerMillionTokens === "number";

  const efficiencyScore = calculateEfficiencyScore({
    originalMonthlyCost,
    finalMonthlyCost,
    totalMonthlyTokens: baseline.totalMonthlyTokens,
    monthlyInputTokens: baseline.monthlyInputTokens,
    referenceMinBlendedRate,
    cacheablePromptPercentage,
    batchEligiblePercentage,
    supportsCaching,
    supportsBatch,
  });

  // Collect model alternatives (cheaper supported models for reference)
  const modelAlternatives = getSupportedPricingModels()
    .filter(
      (candidate) =>
        candidate.modelId !== pricing.modelId &&
        candidate.currency === pricing.currency &&
        candidate.qualityProfile?.supportedTiers?.includes(
          workload.qualityRequirement
        )
    )
    .map((candidate) => {
      const altBase = calculateBaseCost({
        monthlyRequests: workload.monthlyRequests,
        avgInputTokens: workload.avgInputTokens,
        avgOutputTokens: workload.avgOutputTokens,
        inputPricePerMillionTokens: candidate.inputPricePerMillionTokens,
        outputPricePerMillionTokens: candidate.outputPricePerMillionTokens,
        currency: candidate.currency,
      });
      return {
        provider: candidate.provider,
        providerId: candidate.providerId,
        modelId: candidate.modelId,
        displayName: candidate.displayName,
        tier: candidate.tier,
        inputPricePerMillionTokens: candidate.inputPricePerMillionTokens,
        outputPricePerMillionTokens: candidate.outputPricePerMillionTokens,
        estimatedMonthlyCost: altBase.totalCost,
        monthlyDifference: altBase.totalCost - originalMonthlyCost,
        pricingSourceUrl: candidate.pricingSourceUrl,
        verifiedAt: candidate.verifiedAt,
        evidenceStatus: candidate.qualityProfile?.evidenceStatus || "unverified",
        needsVerification: true,
        limitations:
          "Quality equivalence is not guaranteed without task-specific evaluation.",
      };
    })
    .filter((alt) => alt.estimatedMonthlyCost < originalMonthlyCost)
    .sort((a, b) => a.estimatedMonthlyCost - b.estimatedMonthlyCost)
    .slice(0, 5);

  // Collect technical-only savings (excluding assumed committed-capacity discount)
  const technicalMonthlyCost = Math.max(0, step4.costAfter);
  const technicalSavings = Math.max(0, originalMonthlyCost - technicalMonthlyCost);

  return {
    supported: true,
    id: workload.id || null,
    name: workload.name,
    provider: pricing.provider,
    providerId: pricing.providerId,
    model: pricing.modelId,
    displayName: pricing.displayName,
    tier: pricing.tier,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    currency: baseline.currency,
    inputsUsed: {
      monthlyRequests: workload.monthlyRequests,
      avgInputTokens: workload.avgInputTokens,
      avgOutputTokens: workload.avgOutputTokens,
      cacheablePromptPercentage,
      batchEligiblePercentage,
      modelRoutingPercentage: step4.requestedRoutingPercentage,
      committedDiscountPercentage,
    },
    baseline,
    pricing: {
      inputPricePerMillionTokens: pricing.inputPricePerMillionTokens,
      outputPricePerMillionTokens: pricing.outputPricePerMillionTokens,
      cachedInputPricePerMillionTokens: pricing.cachedInputPricePerMillionTokens,
      batchInputPricePerMillionTokens: pricing.batchInputPricePerMillionTokens,
      batchOutputPricePerMillionTokens: pricing.batchOutputPricePerMillionTokens,
      currency: pricing.currency,
      pricingSourceUrl: pricing.pricingSourceUrl,
      verifiedAt: pricing.verifiedAt,
      pricingNotes: pricing.pricingNotes,
    },
    originalMonthlyCost,
    technicalMonthlyCost,
    technicalSavings,
    finalMonthlyCost,
    totalSavings,
    savingsPercentage,
    optimizationOrder: OPTIMIZATION_ORDER,
    optimizationSteps,
    modelAlternatives,
    efficiencyScore,
  };
};
