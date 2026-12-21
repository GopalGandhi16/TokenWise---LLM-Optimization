/**
 * TokenWise — Optimization Strategy E: Meterline Committed-Capacity Discount
 *
 * IMPORTANT PRODUCT ASSUMPTION:
 * - Default 20% assumed discount scenario (configurable 0–100%).
 * - This is NOT an official provider list-price discount.
 * - NEVER represent this as a guaranteed real-world discount.
 * - Applies strictly to the eligible REMAINING spend after all prior waterfall steps.
 */

export const DEFAULT_COMMITTED_CAPACITY_DISCOUNT_PCT = 20;

export const applyCommittedCapacityDiscount = ({
  costBefore,
  committedDiscountPercentage = DEFAULT_COMMITTED_CAPACITY_DISCOUNT_PCT,
}) => {
  const safePct = Math.min(
    100,
    Math.max(
      0,
      typeof committedDiscountPercentage === "number" &&
        Number.isFinite(committedDiscountPercentage)
        ? committedDiscountPercentage
        : DEFAULT_COMMITTED_CAPACITY_DISCOUNT_PCT
    )
  );

  const savings =
    costBefore > 0 ? Math.min(costBefore, costBefore * (safePct / 100)) : 0;
  const costAfter = Math.max(0, costBefore - savings);

  return {
    strategy: "committed_capacity_discount",
    label: "Meterline Committed-Capacity Discount (Assumed Scenario)",
    isAssumedScenario: true,
    applied: savings > 0,
    eligibleTrafficPercentage: safePct > 0 ? 100 : 0,
    discountPercentage: safePct,
    costBefore,
    savings,
    costAfter,
    reason:
      safePct > 0
        ? `Applies a configurable ${safePct}% product-assumption discount scenario to the remaining eligible monthly spend after technical optimizations.`
        : "Committed-capacity discount assumption is set to 0%.",
    assumptions: [
      `PRODUCT ASSUMPTION ONLY: ${safePct}% committed-capacity discount is a hypothetical Meterline scenario, NOT an official provider discount.`,
      "Applied strictly to remaining spend after Model Downgrade, Prompt Caching, Batch Pricing, and Smart Model Routing.",
    ],
    tradeOffs:
      "Real committed-capacity contracts typically require minimum monthly/annual spend commitments, volume locks, or dedicated throughput reservations.",
    limitations:
      "Not guaranteed in production. Actual enterprise/committed-use pricing must be negotiated directly with your provider or Meterline.",
    evidenceStatus: "product_assumption",
    needsVerification: true,
    pricingSourceUrl: null,
  };
};
