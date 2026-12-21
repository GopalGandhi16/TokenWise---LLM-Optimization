/**
 * TokenWise — Deterministic Base Cost Calculation Engine
 *
 * Pure JavaScript calculation function. No network calls, no AI/Gemini calls,
 * no rounding inside intermediate math.
 */

const TOKENS_PER_MILLION = 1_000_000;

const assertValidNonNegativeFinite = (value, fieldName) => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${fieldName} must be a valid finite number.`);
  }
  if (value < 0) {
    throw new Error(`${fieldName} cannot be negative.`);
  }
};

/**
 * Safely rounds a numeric currency value ONLY for presentation/formatting.
 * Never use this for intermediate calculations.
 */
export const roundCurrency = (value, decimals = 6) => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

/**
 * Calculates deterministic monthly baseline LLM API cost for a single workload.
 *
 * @param {object} params
 * @param {number} params.monthlyRequests
 * @param {number} params.avgInputTokens
 * @param {number} params.avgOutputTokens
 * @param {number} params.inputPricePerMillionTokens
 * @param {number} params.outputPricePerMillionTokens
 * @param {string} [params.currency="USD"]
 */
export const calculateBaseCost = (params) => {
  if (!params || typeof params !== "object") {
    throw new Error("Calculation parameters must be provided as an object.");
  }

  const {
    monthlyRequests,
    avgInputTokens,
    avgOutputTokens,
    inputPricePerMillionTokens,
    outputPricePerMillionTokens,
    currency = "USD",
  } = params;

  assertValidNonNegativeFinite(monthlyRequests, "monthlyRequests");
  assertValidNonNegativeFinite(avgInputTokens, "avgInputTokens");
  assertValidNonNegativeFinite(avgOutputTokens, "avgOutputTokens");
  assertValidNonNegativeFinite(
    inputPricePerMillionTokens,
    "inputPricePerMillionTokens"
  );
  assertValidNonNegativeFinite(
    outputPricePerMillionTokens,
    "outputPricePerMillionTokens"
  );

  if (typeof currency !== "string" || currency.trim().length === 0) {
    throw new Error("currency must be a non-empty string.");
  }

  const monthlyInputTokens = monthlyRequests * avgInputTokens;
  const monthlyOutputTokens = monthlyRequests * avgOutputTokens;

  if (
    !Number.isFinite(monthlyInputTokens) ||
    !Number.isFinite(monthlyOutputTokens)
  ) {
    throw new Error("Token volume overflowed into a non-finite number.");
  }

  const inputCost =
    (monthlyInputTokens / TOKENS_PER_MILLION) * inputPricePerMillionTokens;
  const outputCost =
    (monthlyOutputTokens / TOKENS_PER_MILLION) * outputPricePerMillionTokens;
  const totalCost = inputCost + outputCost;

  if (
    !Number.isFinite(inputCost) ||
    !Number.isFinite(outputCost) ||
    !Number.isFinite(totalCost)
  ) {
    throw new Error("Calculated cost overflowed into a non-finite number.");
  }

  return {
    currency: currency.trim().toUpperCase(),
    monthlyRequests,
    avgInputTokens,
    avgOutputTokens,
    monthlyInputTokens,
    monthlyOutputTokens,
    totalMonthlyTokens: monthlyInputTokens + monthlyOutputTokens,
    inputPricePerMillionTokens,
    outputPricePerMillionTokens,
    inputCost,
    outputCost,
    totalCost,
    costPerRequest: monthlyRequests > 0 ? totalCost / monthlyRequests : 0,
  };
};
