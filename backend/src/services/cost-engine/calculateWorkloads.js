/**
 * TokenWise — Multi-Workload Aggregation Service
 *
 * Calculates each workload separately using verified server-side pricing,
 * aggregates supported workloads into a combined optimization waterfall,
 * and reports unsupported models gracefully without silently dropping or inventing prices.
 */

import { PRICING_CURRENCY, PRICING_VERIFIED_DATE } from "../../data/model-pricing/modelPricing.js";
import { runWorkloadOptimizationWaterfall, OPTIMIZATION_ORDER } from "../optimization/runOptimizationWaterfall.js";
import { interpretScoreBand, SCORE_FORMULA_DESCRIPTION } from "./calculateEfficiencyScore.js";

const STRATEGY_LABELS = {
  model_downgrade: "Model Downgrade",
  prompt_caching: "Prompt Caching",
  batch_pricing: "Batch Pricing",
  smart_model_routing: "Smart Model Routing",
  committed_capacity_discount:
    "Meterline Committed-Capacity Discount (Assumed Scenario)",
};

export const calculateWorkloads = (workloads, options = {}) => {
  const isSimulated = Boolean(options.isSimulated);
  const results = workloads.map((workload) =>
    runWorkloadOptimizationWaterfall(workload, options)
  );

  const supportedWorkloads = results.filter((r) => r.supported);
  const unsupportedWorkloads = results.filter((r) => !r.supported);

  // Sum baseline and final costs across supported workloads (USD only)
  const originalMonthlyCost = supportedWorkloads.reduce(
    (sum, item) => sum + item.originalMonthlyCost,
    0
  );
  const technicalMonthlyCost = supportedWorkloads.reduce(
    (sum, item) => sum + item.technicalMonthlyCost,
    0
  );
  const finalMonthlyCost = supportedWorkloads.reduce(
    (sum, item) => sum + item.finalMonthlyCost,
    0
  );

  const totalSavings = Math.min(
    originalMonthlyCost,
    Math.max(0, originalMonthlyCost - finalMonthlyCost)
  );
  const technicalSavings = Math.min(
    originalMonthlyCost,
    Math.max(0, originalMonthlyCost - technicalMonthlyCost)
  );
  const savingsPercentage =
    originalMonthlyCost > 0 ? (totalSavings / originalMonthlyCost) * 100 : 0;

  // Build combined sequential waterfall across supported workloads
  let runningCost = originalMonthlyCost;
  const optimizationSteps = OPTIMIZATION_ORDER.map((strategy) => {
    const costBefore = runningCost;
    const strategySavingsRaw = supportedWorkloads.reduce((sum, item) => {
      const step = item.optimizationSteps.find((s) => s.strategy === strategy);
      return sum + (step ? step.savings : 0);
    }, 0);
    const savings = Math.min(costBefore, Math.max(0, strategySavingsRaw));
    const costAfter = Math.max(0, costBefore - savings);
    runningCost = costAfter;

    const matchingSteps = supportedWorkloads
      .map((item) => item.optimizationSteps.find((s) => s.strategy === strategy))
      .filter(Boolean);

    const anyApplied = matchingSteps.some((s) => s.applied);
    const anyNeedsVerification = matchingSteps.some((s) => s.needsVerification);

    return {
      strategy,
      label: STRATEGY_LABELS[strategy],
      isAssumedScenario: strategy === "committed_capacity_discount",
      applied: anyApplied,
      costBefore,
      savings,
      costAfter,
      needsVerification: anyNeedsVerification,
      appliedWorkloadCount: matchingSteps.filter((s) => s.applied).length,
      totalSupportedWorkloads: supportedWorkloads.length,
    };
  });

  // Aggregate weighted Cost Efficiency Score (weighted by baseline cost, or simple average if $0)
  let aggregateEfficiencyScore = null;
  if (supportedWorkloads.length > 0) {
    const weightedScoreRaw =
      originalMonthlyCost > 0
        ? supportedWorkloads.reduce(
            (sum, w) => sum + w.efficiencyScore.score * w.originalMonthlyCost,
            0
          ) / originalMonthlyCost
        : supportedWorkloads.reduce((sum, w) => sum + w.efficiencyScore.score, 0) /
          supportedWorkloads.length;

    const score = Math.round(Math.min(100, Math.max(0, weightedScoreRaw)));
    const bandInfo = interpretScoreBand(score);
    aggregateEfficiencyScore = {
      score,
      scale: { min: 0, max: 100 },
      band: bandInfo.band,
      meaning: bandInfo.meaning,
      disclaimer:
        "TokenWise internal heuristic score (not an industry-standard benchmark and never AI-generated).",
      formula: SCORE_FORMULA_DESCRIPTION,
      weightingMethod:
        originalMonthlyCost > 0
          ? "Weighted by each workload's original monthly spend."
          : "Simple mean across supported workloads (zero total spend).",
    };
  }

  // Collect deduplicated pricing sources cited in this calculation
  const sourceMap = new Map();
  for (const w of supportedWorkloads) {
    const url = w.pricing.pricingSourceUrl;
    if (!url) continue;
    if (!sourceMap.has(url)) {
      sourceMap.set(url, {
        provider: w.provider,
        pricingSourceUrl: url,
        verifiedAt: w.pricing.verifiedAt,
        models: [],
      });
    }
    const group = sourceMap.get(url);
    if (!group.models.includes(w.model)) {
      group.models.push(w.model);
    }
  }

  return {
    currency: PRICING_CURRENCY,
    pricingVerifiedAt: PRICING_VERIFIED_DATE,
    isSimulated,
    optimizationOrder: OPTIMIZATION_ORDER,
    workloadCount: workloads.length,
    supportedWorkloadCount: supportedWorkloads.length,
    unsupportedWorkloadCount: unsupportedWorkloads.length,
    originalMonthlyCost,
    technicalMonthlyCost,
    technicalSavings,
    finalMonthlyCost,
    totalSavings,
    savingsPercentage,
    optimizationSteps,
    efficiencyScore: aggregateEfficiencyScore,
    workloads: supportedWorkloads,
    unsupportedWorkloads,
    pricingSources: Array.from(sourceMap.values()),
    globalAssumptions: [
      "All calculations run deterministically on the backend using verified official USD pricing (never Gemini).",
      "Frontend-provided pricing fields are strictly ignored.",
      "Sequential waterfall prevents double-counting: Model Downgrade excludes its moved traffic from Smart Model Routing.",
      "Batch Pricing applies only to uncached input tokens and output tokens (no stacked discount on cached tokens).",
      "Meterline Committed-Capacity Discount is a configurable product assumption scenario — NOT an official provider list-price discount.",
      "Quality comparisons lack bundled independent benchmark datasets and must be validated on your own prompts.",
    ],
    limitations: [
      "Cache write surcharges (Anthropic/Google) and hourly cache storage fees (Google) are excluded from steady-state read savings.",
      "Reasoning models (o3-mini, Claude 3.7 Sonnet, Gemini 4 Carbon) bill internal reasoning/thinking tokens as output tokens.",
      "Open-weights Meta Llama models and retired DeepSeek aliases are marked unsupported and excluded from cost totals.",
      "Gemini 3.8 Flash uses introductory pricing valid through 2026-12-31 ($0.75/$3.75); Google's scheduled 2027-01-01 rate is $1.50/$7.50.",
      "DeepSeek Flash uses official PEAK rates conservatively; off-peak traffic is 50% lower.",
    ],
  };
};
