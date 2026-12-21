/**
 * TokenWise — Optimization Strategy A: Model Downgrade
 *
 * Identifies a cheaper supported model from the verified pricing catalogue
 * that respects the workload's quality requirement.
 *
 * IMPORTANT:
 * - Quality equivalence is NEVER guaranteed without task-specific benchmarks.
 * - Because TokenWise does not bundle independent benchmark scores, downgrade
 *   recommendations are explicitly flagged `evidenceStatus: "unverified"` /
 *   `needsVerification: true`.
 * - Tracks `downgradedTrafficShare` explicitly so Smart Model Routing cannot
 *   double-optimize the same requests.
 */

import { getSupportedPricingModels } from "../../data/model-pricing/modelPricing.js";

export const DEFAULT_DOWNGRADE_ELIGIBILITY_BY_QUALITY = {
  critical: 0,
  high: 25,
  balanced: 50,
  economy: 75,
};

const computeMonthlyCostForModel = (model, monthlyInputTokens, monthlyOutputTokens) => {
  const inputCost =
    (monthlyInputTokens / 1_000_000) * model.inputPricePerMillionTokens;
  const outputCost =
    (monthlyOutputTokens / 1_000_000) * model.outputPricePerMillionTokens;
  return inputCost + outputCost;
};

/**
 * Selects the best cheaper supported model respecting qualityRequirement.
 */
export const findDowngradeCandidate = ({
  currentModel,
  qualityRequirement,
  monthlyInputTokens,
  monthlyOutputTokens,
  excludeModelIds = [],
}) => {
  if (!currentModel || !currentModel.supported) {
    return null;
  }

  const currentCost = computeMonthlyCostForModel(
    currentModel,
    monthlyInputTokens,
    monthlyOutputTokens
  );

  const candidates = getSupportedPricingModels()
    .filter((candidate) => {
      if (candidate.modelId === currentModel.modelId) return false;
      if (excludeModelIds.includes(candidate.modelId)) return false;
      if (candidate.currency !== currentModel.currency) return false;
      if (!candidate.qualityProfile?.supportedTiers?.includes(qualityRequirement)) {
        return false;
      }
      const candidateCost = computeMonthlyCostForModel(
        candidate,
        monthlyInputTokens,
        monthlyOutputTokens
      );
      return candidateCost < currentCost;
    })
    .map((candidate) => ({
      model: candidate,
      projectedCost: computeMonthlyCostForModel(
        candidate,
        monthlyInputTokens,
        monthlyOutputTokens
      ),
    }))
    // Prefer same provider when ties exist, otherwise lowest cost
    .sort((a, b) => {
      if (a.projectedCost !== b.projectedCost) {
        return a.projectedCost - b.projectedCost;
      }
      const aSameProvider = a.model.providerId === currentModel.providerId ? 0 : 1;
      const bSameProvider = b.model.providerId === currentModel.providerId ? 0 : 1;
      return aSameProvider - bSameProvider;
    });

  return candidates.length > 0 ? candidates[0].model : null;
};

export const applyModelDowngrade = ({
  currentModel,
  qualityRequirement,
  monthlyRequests,
  monthlyInputTokens,
  monthlyOutputTokens,
  costBefore,
  downgradeEligiblePercentage,
}) => {
  const defaultEligibility =
    DEFAULT_DOWNGRADE_ELIGIBILITY_BY_QUALITY[qualityRequirement] ?? 0;
  const resolvedEligibility =
    typeof downgradeEligiblePercentage === "number" &&
    Number.isFinite(downgradeEligiblePercentage)
      ? Math.min(100, Math.max(0, downgradeEligiblePercentage))
      : defaultEligibility;

  if (resolvedEligibility === 0 || qualityRequirement === "critical") {
    return {
      strategy: "model_downgrade",
      label: "Model Downgrade",
      applied: false,
      eligibleTrafficPercentage: 0,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      downgradedShare: 0,
      targetModel: null,
      reason:
        qualityRequirement === "critical"
          ? "No automatic downgrade applied for mission-critical workloads to protect accuracy."
          : "Downgrade traffic share is set to 0%.",
      assumptions: [
        "Mission-critical traffic stays on the selected primary model unless manually tested and migrated.",
      ],
      tradeOffs: "Preserves current model output behavior with zero migration savings.",
      limitations:
        "Independent task-specific quality benchmarks are not bundled in TokenWise.",
      evidenceStatus: "not_applicable",
      needsVerification: false,
      pricingSourceUrl: currentModel.pricingSourceUrl,
    };
  }

  const targetModel = findDowngradeCandidate({
    currentModel,
    qualityRequirement,
    monthlyInputTokens,
    monthlyOutputTokens,
  });

  if (!targetModel || costBefore <= 0) {
    return {
      strategy: "model_downgrade",
      label: "Model Downgrade",
      applied: false,
      eligibleTrafficPercentage: 0,
      costBefore,
      savings: 0,
      costAfter: costBefore,
      downgradedShare: 0,
      targetModel: null,
      reason: targetModel
        ? "Baseline cost is $0, so no downgrade savings apply."
        : `No lower-cost supported model matches quality tier "${qualityRequirement}".`,
      assumptions: [
        "Only models with verified official pricing in USD are eligible as alternatives.",
      ],
      tradeOffs: "None.",
      limitations:
        "Open-weights and retired models are excluded because official first-party API pricing is unavailable.",
      evidenceStatus: "not_applicable",
      needsVerification: false,
      pricingSourceUrl: currentModel.pricingSourceUrl,
    };
  }

  const downgradedShare = resolvedEligibility / 100;
  const currentSliceCost =
    computeMonthlyCostForModel(
      currentModel,
      monthlyInputTokens * downgradedShare,
      monthlyOutputTokens * downgradedShare
    );
  const targetSliceCost =
    computeMonthlyCostForModel(
      targetModel,
      monthlyInputTokens * downgradedShare,
      monthlyOutputTokens * downgradedShare
    );

  const rawSavings = Math.max(0, currentSliceCost - targetSliceCost);
  const savings = Math.min(costBefore, rawSavings);
  const costAfter = Math.max(0, costBefore - savings);

  return {
    strategy: "model_downgrade",
    label: "Model Downgrade",
    applied: savings > 0,
    eligibleTrafficPercentage: resolvedEligibility,
    downgradedShare,
    costBefore,
    savings,
    costAfter,
    downgradedRequests: monthlyRequests * downgradedShare,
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
    reason: `Shifts ${resolvedEligibility}% of requests from ${currentModel.displayName} to ${targetModel.displayName} based on lower verified token pricing within the "${qualityRequirement}" tier.`,
    assumptions: [
      `Assumes ${resolvedEligibility}% of workload requests can be migrated to ${targetModel.displayName}.`,
      "Downgraded requests are excluded from Smart Model Routing to prevent double-counting.",
      "Assumes identical average input and output token counts on the target model.",
    ],
    tradeOffs:
      "Unverified quality difference: lower-cost models may produce less accurate or differently formatted responses on edge cases.",
    limitations:
      "Needs verification: recommendation relies on provider tier positioning only (no independent benchmark proof bundled). Run an evaluation suite on real prompts before switching production traffic.",
    evidenceStatus: "unverified",
    needsVerification: true,
    pricingSourceUrl: targetModel.pricingSourceUrl,
  };
};
