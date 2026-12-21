/**
 * TokenWise — Optimization Strategy D: Smart Model Routing
 *
 * Deterministic traffic-splitting estimation across verified models.
 *
 * STRICT DOUBLE-COUNT PREVENTION:
 * - Only operates on the REMAINING primary-model traffic that was NOT already
 *   reassigned by Model Downgrade.
 * - Compares the exact current effective cost of that slice (after Prompt Caching
 *   and Batch Pricing were already applied) against the equivalent cost on the
 *   target routing model using only verified prices.
 * - Never fabricates quality benchmarks.
 */

import { findDowngradeCandidate } from "./modelDowngrade.js";

export const DEFAULT_ROUTING_ELIGIBILITY_BY_QUALITY = {
  critical: 0,
  high: 20,
  balanced: 35,
  economy: 50,
};

/**
 * Computes exact cost for a token slice on a given model, preserving the same
 * cached-input and batch-eligible splits conservatively.
 */
const computeSliceEffectiveCost = ({
  model,
  inputTokens,
  outputTokens,
  cachedRatio,
  batchRatio,
}) => {
  const hasCache =
    typeof model.cachedInputPricePerMillionTokens === "number" &&
    Number.isFinite(model.cachedInputPricePerMillionTokens) &&
    model.cachedInputPricePerMillionTokens < model.inputPricePerMillionTokens;

  const hasBatch =
    typeof model.batchInputPricePerMillionTokens === "number" &&
    Number.isFinite(model.batchInputPricePerMillionTokens) &&
    typeof model.batchOutputPricePerMillionTokens === "number" &&
    Number.isFinite(model.batchOutputPricePerMillionTokens);

  const cachedInput = hasCache ? inputTokens * cachedRatio : 0;
  const uncachedInput = inputTokens - cachedInput;

  const batchUncachedInput = hasBatch ? uncachedInput * batchRatio : 0;
  const realtimeUncachedInput = uncachedInput - batchUncachedInput;

  const batchOutput = hasBatch ? outputTokens * batchRatio : 0;
  const realtimeOutput = outputTokens - batchOutput;

  const inputCost =
    (cachedInput / 1_000_000) * (hasCache ? model.cachedInputPricePerMillionTokens : 0) +
    (batchUncachedInput / 1_000_000) *
      (hasBatch ? model.batchInputPricePerMillionTokens : model.inputPricePerMillionTokens) +
    (realtimeUncachedInput / 1_000_000) * model.inputPricePerMillionTokens;

  const outputCost =
    (batchOutput / 1_000_000) *
      (hasBatch ? model.batchOutputPricePerMillionTokens : model.outputPricePerMillionTokens) +
    (realtimeOutput / 1_000_000) * model.outputPricePerMillionTokens;

  return inputCost + outputCost;
};

export const applySmartRouting = ({
  primaryBucket,
  downgradeModelId,
  qualityRequirement,
  costBefore,
  modelRoutingPercentage,
  isSimulatedOverride = false,
}) => {
  const defaultRoutingPct =
    DEFAULT_ROUTING_ELIGIBILITY_BY_QUALITY[qualityRequirement] ?? 0;
  const requestedPct =
    typeof modelRoutingPercentage === "number" &&
    Number.isFinite(modelRoutingPercentage)
      ? Math.min(100, Math.max(0, modelRoutingPercentage))
      : defaultRoutingPct;

  // If no primary traffic remains after Model Downgrade, routing MUST do nothing
  if (!primaryBucket || primaryBucket.requests <= 0 || requestedPct === 0 || costBefore <= 0) {
    return {
      strategy: "smart_model_routing",
      label: "Smart Model Routing",
      applied: false,
      eligibleTrafficPercentage: 0,
      requestedRoutingPercentage: requestedPct,
      remainingPoolSharePercentage: primaryBucket ? primaryBucket.share * 100 : 0,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      routingAllocation: [],
      reason:
        !primaryBucket || primaryBucket.requests <= 0
          ? "All traffic was already assigned by Model Downgrade; no remaining traffic to route."
          : requestedPct === 0
            ? "Smart routing percentage is 0%."
            : "No billable cost remains before smart routing.",
      assumptions: [
        "Smart routing only splits remaining primary-model requests not already moved by Model Downgrade.",
      ],
      tradeOffs: "None when disabled.",
      limitations:
        "Independent routing accuracy benchmarks are not bundled in TokenWise.",
      evidenceStatus: "not_applicable",
      needsVerification: false,
      pricingSourceUrl: primaryBucket?.model?.pricingSourceUrl || null,
    };
  }

  // Respect quality tier unless the user explicitly runs a What-If override
  if (qualityRequirement === "critical" && !isSimulatedOverride) {
    return {
      strategy: "smart_model_routing",
      label: "Smart Model Routing",
      applied: false,
      eligibleTrafficPercentage: 0,
      requestedRoutingPercentage: requestedPct,
      remainingPoolSharePercentage: primaryBucket.share * 100,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      routingAllocation: [
        {
          modelId: primaryBucket.model.modelId,
          displayName: primaryBucket.model.displayName,
          trafficPercentageOfTotal: primaryBucket.share * 100,
        },
      ],
      reason:
        "Automatic routing is kept at 0% for mission-critical workloads to avoid unverified quality loss.",
      assumptions: [
        "Enable routing in the What-If simulator only after building an automated eval/classifier gate.",
      ],
      tradeOffs: "Preserves consistent primary-model behavior.",
      limitations: "No verified routing benchmark dataset is bundled.",
      evidenceStatus: "not_applicable",
      needsVerification: false,
      pricingSourceUrl: primaryBucket.model.pricingSourceUrl,
    };
  }

  // Pick a verified cheaper routing target; prefer a distinct model if available,
  // otherwise allow routing remaining traffic to the same lower-tier candidate pool
  const routingQuality =
    qualityRequirement === "critical" ? "high" : qualityRequirement;

  let targetModel = findDowngradeCandidate({
    currentModel: primaryBucket.model,
    qualityRequirement: routingQuality,
    monthlyInputTokens: primaryBucket.inputTokens,
    monthlyOutputTokens: primaryBucket.outputTokens,
    excludeModelIds: downgradeModelId ? [downgradeModelId] : [],
  });

  if (!targetModel) {
    targetModel = findDowngradeCandidate({
      currentModel: primaryBucket.model,
      qualityRequirement: routingQuality,
      monthlyInputTokens: primaryBucket.inputTokens,
      monthlyOutputTokens: primaryBucket.outputTokens,
    });
  }

  if (!targetModel) {
    return {
      strategy: "smart_model_routing",
      label: "Smart Model Routing",
      applied: false,
      eligibleTrafficPercentage: 0,
      requestedRoutingPercentage: requestedPct,
      remainingPoolSharePercentage: primaryBucket.share * 100,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      routingAllocation: [
        {
          modelId: primaryBucket.model.modelId,
          displayName: primaryBucket.model.displayName,
          trafficPercentageOfTotal: primaryBucket.share * 100,
        },
      ],
      reason: `No lower-cost verified routing target exists for remaining ${primaryBucket.model.displayName} traffic at quality tier "${qualityRequirement}".`,
      assumptions: [
        "Only supported models with verified USD pricing are considered.",
      ],
      tradeOffs: "None.",
      limitations: "No suitable lower-cost verified alternative found.",
      evidenceStatus: "not_applicable",
      needsVerification: false,
      pricingSourceUrl: primaryBucket.model.pricingSourceUrl,
    };
  }

  const routeFractionOfRemaining = requestedPct / 100;
  const effectiveShareOfTotal = primaryBucket.share * routeFractionOfRemaining;

  const routedInput = primaryBucket.inputTokens * routeFractionOfRemaining;
  const routedOutput = primaryBucket.outputTokens * routeFractionOfRemaining;
  const cachedRatio =
    primaryBucket.inputTokens > 0
      ? (primaryBucket.cachedInputTokens || 0) / primaryBucket.inputTokens
      : 0;
  const batchRatio = primaryBucket.batchShareApplied || 0;

  const currentRoutedCost = computeSliceEffectiveCost({
    model: primaryBucket.model,
    inputTokens: routedInput,
    outputTokens: routedOutput,
    cachedRatio,
    batchRatio,
  });

  const targetRoutedCost = computeSliceEffectiveCost({
    model: targetModel,
    inputTokens: routedInput,
    outputTokens: routedOutput,
    cachedRatio,
    batchRatio,
  });

  const rawSavings = Math.max(0, currentRoutedCost - targetRoutedCost);
  const savings = Math.min(costBefore, rawSavings);
  const costAfter = Math.max(0, costBefore - savings);

  return {
    strategy: "smart_model_routing",
    label: "Smart Model Routing",
    applied: savings > 0,
    eligibleTrafficPercentage: Math.round(effectiveShareOfTotal * 10000) / 100,
    requestedRoutingPercentage: requestedPct,
    remainingPoolSharePercentage: Math.round(primaryBucket.share * 10000) / 100,
    costBefore,
    savings,
    costAfter,
    targetModel: {
      provider: targetModel.provider,
      providerId: targetModel.providerId,
      modelId: targetModel.modelId,
      displayName: targetModel.displayName,
      tier: targetModel.tier,
      inputPricePerMillionTokens: targetModel.inputPricePerMillionTokens,
      outputPricePerMillionTokens: targetModel.outputPricePerMillionTokens,
      pricingSourceUrl: targetModel.pricingSourceUrl,
      verifiedAt: targetModel.verifiedAt,
    },
    routingAllocation: [
      {
        modelId: targetModel.modelId,
        displayName: targetModel.displayName,
        trafficPercentageOfTotal: Math.round(effectiveShareOfTotal * 10000) / 100,
        role: "Routed simpler requests",
      },
      {
        modelId: primaryBucket.model.modelId,
        displayName: primaryBucket.model.displayName,
        trafficPercentageOfTotal:
          Math.round((primaryBucket.share - effectiveShareOfTotal) * 10000) / 100,
        role: "Retained complex requests",
      },
    ],
    reason: `Routes ${requestedPct}% of the remaining un-downgraded pool (${Math.round(effectiveShareOfTotal * 10000) / 100}% of total workload requests) from ${primaryBucket.model.displayName} to ${targetModel.displayName}. Incremental savings reflect remaining effective token costs after caching and batching.`,
    assumptions: [
      `Assumes a request router/classifier can distinguish simpler requests (${requestedPct}% of remaining pool) reliably.`,
      "Never double-counts requests already moved by Model Downgrade.",
      "Computes incremental savings against post-cache/post-batch effective pricing.",
      ...(qualityRequirement === "critical" && isSimulatedOverride
        ? ["WARNING: You are simulating routing on a mission-critical workload — validate carefully before deploying."]
        : []),
    ],
    tradeOffs:
      "Adds minor classifier/routing latency and engineering maintenance; misrouted complex queries may degrade response quality.",
    limitations:
      "Needs verification: TokenWise does not bundle independent routing accuracy benchmarks. Test classifier thresholds on real production traffic.",
    evidenceStatus: "unverified",
    needsVerification: true,
    pricingSourceUrl: targetModel.pricingSourceUrl,
  };
};
