import { describe, expect, it } from "vitest";
import { calculateBaseCost, roundCurrency } from "../src/services/cost-engine/calculateBaseCost.js";
import { runWorkloadOptimizationWaterfall } from "../src/services/optimization/runOptimizationWaterfall.js";
import { calculateWorkloads } from "../src/services/cost-engine/calculateWorkloads.js";
import { applyPromptCaching } from "../src/services/optimization/promptCaching.js";
import { applyBatchPricing } from "../src/services/optimization/batchPricing.js";
import { applyCommittedCapacityDiscount } from "../src/services/optimization/committedCapacityDiscount.js";
import { getModelPricing } from "../src/data/model-pricing/modelPricing.js";
import { calculateCosts } from "../src/controllers/calculateController.js";

const SAMPLE_WORKLOAD = {
  id: "wl-test-1",
  name: "Customer Support Chatbot",
  provider: "openai",
  model: "gpt-4o-2024-08-06",
  monthlyRequests: 100000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat_support",
  qualityRequirement: "balanced",
  cacheablePromptPercentage: 40,
  batchEligiblePercentage: 20,
};

describe("TokenWise Deterministic Cost Engine (Sprint 4)", () => {
  it("1. calculates baseline input and output token costs accurately", () => {
    const result = calculateBaseCost({
      monthlyRequests: 100000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      inputPricePerMillionTokens: 2.5,
      outputPricePerMillionTokens: 10.0,
    });

    expect(result.currency).toBe("USD");
    expect(result.monthlyInputTokens).toBe(100_000_000);
    expect(result.monthlyOutputTokens).toBe(50_000_000);
    // (100M / 1M) * $2.50 = $250
    expect(result.inputCost).toBeCloseTo(250, 8);
    // (50M / 1M) * $10.00 = $500
    expect(result.outputCost).toBeCloseTo(500, 8);
    expect(result.totalCost).toBeCloseTo(750, 8);
  });

  it("2. calculates prompt caching savings on eligible input tokens only (never output)", () => {
    const model = getModelPricing("gpt-4o-2024-08-06");
    // 100M input tokens, 50M output tokens. Std in $2.50, cached in $1.25 -> delta $1.25/1M
    const cacheResult = applyPromptCaching({
      buckets: [
        {
          id: "primary",
          model,
          share: 1,
          requests: 100000,
          inputTokens: 100_000_000,
          outputTokens: 50_000_000,
        },
      ],
      cacheablePromptPercentage: 40,
      costBefore: 750,
    });

    // 40% of 100M = 40M cached input tokens -> 40 * ($2.50 - $1.25) = $50 savings
    expect(cacheResult.applied).toBe(true);
    expect(cacheResult.cachedInputTokensTotal).toBeCloseTo(40_000_000, 6);
    expect(cacheResult.savings).toBeCloseTo(50, 8);
    expect(cacheResult.costAfter).toBeCloseTo(700, 8);
    // Output tokens are untouched
    expect(cacheResult.nextBuckets[0].outputTokens).toBe(50_000_000);
  });

  it("2b. returns zero caching savings when model has no verified cached price or 0% eligible", () => {
    const noCacheModel = getModelPricing("mistral-small-latest");
    expect(noCacheModel.cachedInputPricePerMillionTokens).toBeNull();

    const skipped = applyPromptCaching({
      buckets: [
        {
          id: "primary",
          model: noCacheModel,
          share: 1,
          requests: 100000,
          inputTokens: 100_000_000,
          outputTokens: 50_000_000,
        },
      ],
      cacheablePromptPercentage: 60,
      costBefore: 45,
    });
    expect(skipped.applied).toBe(false);
    expect(skipped.savings).toBe(0);
    expect(skipped.costAfter).toBe(45);

    const zeroPct = applyPromptCaching({
      buckets: [
        {
          id: "primary",
          model: getModelPricing("gpt-4.1"),
          share: 1,
          requests: 1000,
          inputTokens: 1_000_000,
          outputTokens: 1_000_000,
        },
      ],
      cacheablePromptPercentage: 0,
      costBefore: 10,
    });
    expect(zeroPct.applied).toBe(false);
    expect(zeroPct.savings).toBe(0);
  });

  it("3. calculates batch pricing savings strictly on uncached input and output tokens", () => {
    const model = getModelPricing("gpt-4o-2024-08-06");
    // Assume 40M input already cached, 60M uncached input, 50M output
    // Batch share 20%:
    //   uncached input batch = 60M * 0.2 = 12M * ($2.50 - $1.25) = $15
    //   output batch         = 50M * 0.2 = 10M * ($10.00 - $5.00) = $50
    //   Total batch savings  = $65 (cached input tokens NOT double-discounted)
    const batchResult = applyBatchPricing({
      buckets: [
        {
          id: "primary",
          model,
          share: 1,
          requests: 100000,
          inputTokens: 100_000_000,
          cachedInputTokens: 40_000_000,
          uncachedInputTokens: 60_000_000,
          outputTokens: 50_000_000,
        },
      ],
      batchEligiblePercentage: 20,
      costBefore: 700,
    });

    expect(batchResult.applied).toBe(true);
    expect(batchResult.savings).toBeCloseTo(65, 8);
    expect(batchResult.costAfter).toBeCloseTo(635, 8);
  });

  it("3b. applies zero batch savings when official batch pricing is unavailable (DeepSeek Flash)", () => {
    const deepseek = getModelPricing("deepseek-flash");
    expect(deepseek.batchInputPricePerMillionTokens).toBeNull();
    expect(deepseek.batchOutputPricePerMillionTokens).toBeNull();

    const batchResult = applyBatchPricing({
      buckets: [
        {
          id: "primary",
          model: deepseek,
          share: 1,
          requests: 100000,
          inputTokens: 10_000_000,
          uncachedInputTokens: 10_000_000,
          outputTokens: 5_000_000,
        },
      ],
      batchEligiblePercentage: 80,
      costBefore: 9,
    });

    expect(batchResult.applied).toBe(false);
    expect(batchResult.savings).toBe(0);
    expect(batchResult.costAfter).toBe(9);
  });

  it("4. applies model downgrade and smart routing respecting quality requirements", () => {
    // Balanced workload: downgrade and routing should both operate cleanly
    const balanced = runWorkloadOptimizationWaterfall(SAMPLE_WORKLOAD);
    const downgradeStep = balanced.optimizationSteps.find(
      (s) => s.strategy === "model_downgrade"
    );
    const routingStep = balanced.optimizationSteps.find(
      (s) => s.strategy === "smart_model_routing"
    );

    expect(downgradeStep.applied).toBe(true);
    expect(downgradeStep.targetModel).toBeTruthy();
    expect(downgradeStep.needsVerification).toBe(true);
    expect(routingStep.applied).toBe(true);
    // Remaining pool share after downgrade must be strictly < 100%
    expect(routingStep.remainingPoolSharePercentage).toBeCloseTo(
      100 - downgradeStep.eligibleTrafficPercentage,
      4
    );
    // Combined downgraded + routed share can never exceed 100%
    expect(
      downgradeStep.eligibleTrafficPercentage +
        routingStep.eligibleTrafficPercentage
    ).toBeLessThanOrEqual(100);

    // Critical workload: automatic downgrade & routing stay disabled (0%)
    const critical = runWorkloadOptimizationWaterfall({
      ...SAMPLE_WORKLOAD,
      qualityRequirement: "critical",
    });
    const critDowngrade = critical.optimizationSteps.find(
      (s) => s.strategy === "model_downgrade"
    );
    const critRouting = critical.optimizationSteps.find(
      (s) => s.strategy === "smart_model_routing"
    );
    expect(critDowngrade.savings).toBe(0);
    expect(critRouting.savings).toBe(0);
  });

  it("5. strictly prevents double-counting across the entire optimization waterfall", () => {
    const result = runWorkloadOptimizationWaterfall(SAMPLE_WORKLOAD, {
      modelRoutingPercentage: 100,
      cacheablePromptPercentage: 100,
      batchEligiblePercentage: 100,
      committedDiscountPercentage: 20,
    });

    expect(result.supported).toBe(true);
    expect(result.finalMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(result.totalSavings).toBeLessThanOrEqual(result.originalMonthlyCost);
    expect(result.savingsPercentage).toBeGreaterThanOrEqual(0);
    expect(result.savingsPercentage).toBeLessThanOrEqual(100);

    // Verify exact step-by-step chaining invariant
    let expectedCost = result.originalMonthlyCost;
    let sumSavings = 0;
    for (const step of result.optimizationSteps) {
      expect(step.costBefore).toBeCloseTo(expectedCost, 8);
      expect(step.costAfter).toBeCloseTo(step.costBefore - step.savings, 8);
      expect(step.costAfter).toBeGreaterThanOrEqual(0);
      expectedCost = step.costAfter;
      sumSavings += step.savings;
    }

    expect(expectedCost).toBeCloseTo(result.finalMonthlyCost, 8);
    expect(sumSavings).toBeCloseTo(result.totalSavings, 8);
    expect(result.originalMonthlyCost - result.finalMonthlyCost).toBeCloseTo(
      result.totalSavings,
      8
    );

    // Verify committed-capacity discount is explicitly flagged as product assumption
    const committed = result.optimizationSteps.find(
      (s) => s.strategy === "committed_capacity_discount"
    );
    expect(committed.isAssumedScenario).toBe(true);
    expect(committed.evidenceStatus).toBe("product_assumption");
  });

  it("6. handles zero requests and zero tokens safely without NaN or Infinity", () => {
    const zeroRequests = runWorkloadOptimizationWaterfall({
      ...SAMPLE_WORKLOAD,
      monthlyRequests: 0,
    });
    expect(zeroRequests.originalMonthlyCost).toBe(0);
    expect(zeroRequests.finalMonthlyCost).toBe(0);
    expect(zeroRequests.totalSavings).toBe(0);
    expect(zeroRequests.savingsPercentage).toBe(0);
    expect(Number.isFinite(zeroRequests.efficiencyScore.score)).toBe(true);

    const zeroTokens = runWorkloadOptimizationWaterfall({
      ...SAMPLE_WORKLOAD,
      avgInputTokens: 0,
      avgOutputTokens: 0,
    });
    expect(zeroTokens.originalMonthlyCost).toBe(0);
    expect(zeroTokens.finalMonthlyCost).toBe(0);
    expect(zeroTokens.totalSavings).toBe(0);
    expect(Number.isNaN(zeroTokens.savingsPercentage)).toBe(false);
  });

  it("7. rejects invalid negative, NaN, Infinity, and missing pricing inputs", () => {
    expect(() =>
      calculateBaseCost({
        monthlyRequests: -10,
        avgInputTokens: 100,
        avgOutputTokens: 50,
        inputPricePerMillionTokens: 2,
        outputPricePerMillionTokens: 8,
      })
    ).toThrow(/negative/i);

    expect(() =>
      calculateBaseCost({
        monthlyRequests: 100,
        avgInputTokens: -5,
        avgOutputTokens: 50,
        inputPricePerMillionTokens: 2,
        outputPricePerMillionTokens: 8,
      })
    ).toThrow(/negative/i);

    expect(() =>
      calculateBaseCost({
        monthlyRequests: 100,
        avgInputTokens: 100,
        avgOutputTokens: 50,
        inputPricePerMillionTokens: null,
        outputPricePerMillionTokens: 8,
      })
    ).toThrow(/finite number/i);

    expect(() =>
      calculateBaseCost({
        monthlyRequests: Infinity,
        avgInputTokens: 100,
        avgOutputTokens: 50,
        inputPricePerMillionTokens: 2,
        outputPricePerMillionTokens: 8,
      })
    ).toThrow(/finite number/i);

    expect(() =>
      calculateBaseCost({
        monthlyRequests: NaN,
        avgInputTokens: 100,
        avgOutputTokens: 50,
        inputPricePerMillionTokens: 2,
        outputPricePerMillionTokens: 8,
      })
    ).toThrow(/finite number/i);
  });

  it("8. handles unsupported and retired models gracefully without inventing prices", () => {
    const llamaResult = runWorkloadOptimizationWaterfall({
      ...SAMPLE_WORKLOAD,
      provider: "meta",
      model: "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
    });
    expect(llamaResult.supported).toBe(false);
    expect(llamaResult.errorCode).toBe("PRICING_UNAVAILABLE");

    const retiredResult = runWorkloadOptimizationWaterfall({
      ...SAMPLE_WORKLOAD,
      provider: "deepseek",
      model: "deepseek-chat",
    });
    expect(retiredResult.supported).toBe(false);
    expect(retiredResult.errorCode).toBe("PRICING_UNAVAILABLE");

    const unknownResult = runWorkloadOptimizationWaterfall({
      ...SAMPLE_WORKLOAD,
      provider: "openai",
      model: "non-existent-model-xyz",
    });
    expect(unknownResult.supported).toBe(false);
    expect(unknownResult.errorCode).toBe("UNSUPPORTED_MODEL");
  });

  it("9. produces bit-for-bit deterministic results on repeated identical inputs", () => {
    const run1 = calculateWorkloads([SAMPLE_WORKLOAD], {
      isSimulated: true,
      modelRoutingPercentage: 30,
      cacheablePromptPercentage: 45,
      batchEligiblePercentage: 25,
      committedDiscountPercentage: 20,
    });
    const run2 = calculateWorkloads([SAMPLE_WORKLOAD], {
      isSimulated: true,
      modelRoutingPercentage: 30,
      cacheablePromptPercentage: 45,
      batchEligiblePercentage: 25,
      committedDiscountPercentage: 20,
    });

    expect(run1).toEqual(run2);
    expect(run1.efficiencyScore.score).toBe(run2.efficiencyScore.score);
  });

  it("10. ignores frontend-provided pricing overrides in calculate controller", () => {
    let statusCode = null;
    let body = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    let nextError = null;
    calculateCosts(
      {
        body: {
          workloads: [
            {
              ...SAMPLE_WORKLOAD,
              // Malicious/stale frontend price override — MUST be ignored!
              inputPricePerMillionTokens: 0.0001,
              outputPricePerMillionTokens: 0.0001,
            },
          ],
        },
      },
      res,
      (err) => {
        nextError = err;
      }
    );

    expect(nextError).toBeNull();
    expect(statusCode).toBe(200);
    expect(body.success).toBe(true);
    // Must match verified gpt-4o-2024-08-06 baseline ($750), NOT $0.015!
    expect(roundCurrency(body.data.originalMonthlyCost, 2)).toBe(750);
  });

  it("11. supports configurable Meterline committed-capacity discount percentage", () => {
    const defaultDiscount = applyCommittedCapacityDiscount({ costBefore: 100 });
    expect(defaultDiscount.discountPercentage).toBe(20);
    expect(defaultDiscount.savings).toBeCloseTo(20, 8);
    expect(defaultDiscount.costAfter).toBeCloseTo(80, 8);

    const zeroDiscount = applyCommittedCapacityDiscount({
      costBefore: 100,
      committedDiscountPercentage: 0,
    });
    expect(zeroDiscount.savings).toBe(0);
    expect(zeroDiscount.costAfter).toBe(100);
  });
});
