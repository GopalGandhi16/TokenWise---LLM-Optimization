import { env } from "../../config/env.js";

/**
 * Documented Gemini API paid-tier pricing (USD per 1M tokens) used ONLY for
 * the internal daily safety budget guard against TokenWise's own Gemini usage.
 *
 * Sources: ai.google.dev Gemini API pricing documentation (checked Dec 2026).
 * - gemini-3.5-flash-lite: $0.30 input / $2.50 output / $0.03 cached read
 * - gemini-3.8-flash:      $0.75 intro (<= 2026-12-31), $1.50 standard (>= 2027-01-01)
 *                          $3.75 intro / $7.50 standard output
 *                          $0.075 intro / $0.15 standard cached read
 *
 * IMPORTANT LIMITATIONS:
 * - In-memory only: resets when the Node.js process restarts.
 * - Approximate estimate: not an exact billing guarantee.
 * - Not shared across multiple server instances / horizontal replicas.
 * For production hardening, replace this store with persistent atomic tracking
 * (e.g., MongoDB or Redis) and enforce quotas via your Google Cloud Billing alerts.
 */
const getRatesForModel = (modelId, dateStr) => {
  if (modelId === "gemini-3.5-flash-lite") {
    return {
      inputPer1M: 0.3,
      outputPer1M: 2.5,
      cachedInputPer1M: 0.03,
      rateSource: "documented-paid-tier",
    };
  }

  if (modelId === "gemini-3.8-flash") {
    const isIntro = dateStr <= "2026-12-31";
    return {
      inputPer1M: isIntro ? 0.75 : 1.5,
      outputPer1M: isIntro ? 3.75 : 7.5,
      cachedInputPer1M: isIntro ? 0.075 : 0.15,
      rateSource: isIntro ? "documented-intro-tier" : "documented-standard-tier",
    };
  }

  // Fail conservatively if an unmapped GEMINI_MODEL override is configured
  return {
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.2,
    rateSource: "conservative-fallback",
  };
};

// Conservative worst-case fallback per request when usageMetadata is missing
const FALLBACK_INPUT_TOKENS = 1500;
const FALLBACK_OUTPUT_TOKENS = 600;
const PREFLIGHT_RESERVE_USD = 0.01;

const getUtcDateKey = (date = new Date()) => date.toISOString().slice(0, 10);

export const calculateEstimatedGeminiCostUsd = (
  modelId,
  usageMetadata,
  dateStr = getUtcDateKey()
) => {
  const rates = getRatesForModel(modelId, dateStr);

  const hasValidUsage =
    usageMetadata &&
    typeof usageMetadata === "object" &&
    (typeof usageMetadata.promptTokenCount === "number" ||
      typeof usageMetadata.candidatesTokenCount === "number");

  if (!hasValidUsage) {
    const fallbackCost =
      (FALLBACK_INPUT_TOKENS / 1_000_000) * rates.inputPer1M +
      (FALLBACK_OUTPUT_TOKENS / 1_000_000) * rates.outputPer1M;
    return {
      costUsd: fallbackCost,
      inputTokens: FALLBACK_INPUT_TOKENS,
      outputTokens: FALLBACK_OUTPUT_TOKENS,
      cachedTokens: 0,
      estimatedFromFallback: true,
      rateSource: rates.rateSource,
    };
  }

  const promptTokens = Math.max(0, Number(usageMetadata.promptTokenCount) || 0);
  const cachedTokens = Math.min(
    promptTokens,
    Math.max(0, Number(usageMetadata.cachedContentTokenCount) || 0)
  );
  const uncachedInputTokens = Math.max(0, promptTokens - cachedTokens);
  const candidateTokens = Math.max(
    0,
    Number(usageMetadata.candidatesTokenCount) || 0
  );
  const thoughtTokens = Math.max(
    0,
    Number(usageMetadata.thoughtsTokenCount) || 0
  );
  const totalOutputTokens = candidateTokens + thoughtTokens;

  const costUsd =
    (uncachedInputTokens / 1_000_000) * rates.inputPer1M +
    (cachedTokens / 1_000_000) * rates.cachedInputPer1M +
    (totalOutputTokens / 1_000_000) * rates.outputPer1M;

  return {
    costUsd,
    inputTokens: promptTokens,
    outputTokens: totalOutputTokens,
    cachedTokens,
    estimatedFromFallback: false,
    rateSource: rates.rateSource,
  };
};

export const createBudgetTracker = ({
  dailyBudgetUsd = env.dailyLlmBudgetUsd,
  clock = () => new Date(),
} = {}) => {
  const dailyLedger = new Map();

  const getOrCreateEntry = () => {
    const dateKey = getUtcDateKey(clock());
    if (!dailyLedger.has(dateKey)) {
      dailyLedger.set(dateKey, {
        date: dateKey,
        spentUsd: 0,
        reservedUsd: 0,
        requestCount: 0,
        fallbackEstimateCount: 0,
      });
    }
    return dailyLedger.get(dateKey);
  };

  const reserve = () => {
    const entry = getOrCreateEntry();
    if (dailyBudgetUsd <= 0) {
      return {
        allowed: false,
        reason: "budget_disabled",
        spentUsd: entry.spentUsd,
        dailyBudgetUsd,
      };
    }

    const projected = entry.spentUsd + entry.reservedUsd + PREFLIGHT_RESERVE_USD;
    if (entry.spentUsd >= dailyBudgetUsd || projected > dailyBudgetUsd) {
      return {
        allowed: false,
        reason: "budget_exceeded",
        spentUsd: entry.spentUsd,
        dailyBudgetUsd,
      };
    }

    entry.reservedUsd += PREFLIGHT_RESERVE_USD;
    return {
      allowed: true,
      date: entry.date,
      reservedUsd: PREFLIGHT_RESERVE_USD,
    };
  };

  const commit = (reservation, modelId, usageMetadata) => {
    const entry = dailyLedger.get(reservation.date) || getOrCreateEntry();
    entry.reservedUsd = Math.max(0, entry.reservedUsd - reservation.reservedUsd);
    const estimate = calculateEstimatedGeminiCostUsd(
      modelId,
      usageMetadata,
      entry.date
    );
    entry.spentUsd += estimate.costUsd;
    entry.requestCount += 1;
    if (estimate.estimatedFromFallback) {
      entry.fallbackEstimateCount += 1;
    }
    return estimate;
  };

  const release = (reservation, { chargeFallback = false, modelId } = {}) => {
    const entry = dailyLedger.get(reservation.date) || getOrCreateEntry();
    entry.reservedUsd = Math.max(0, entry.reservedUsd - reservation.reservedUsd);
    if (chargeFallback && modelId) {
      const estimate = calculateEstimatedGeminiCostUsd(modelId, null, entry.date);
      entry.spentUsd += estimate.costUsd;
      entry.requestCount += 1;
      entry.fallbackEstimateCount += 1;
    }
  };

  const getStatus = () => {
    const entry = getOrCreateEntry();
    return {
      dateUtc: entry.date,
      dailyBudgetUsd,
      estimatedSpentUsd: Number(entry.spentUsd.toFixed(6)),
      remainingUsd: Number(Math.max(0, dailyBudgetUsd - entry.spentUsd).toFixed(6)),
      requestCount: entry.requestCount,
      fallbackEstimateCount: entry.fallbackEstimateCount,
      trackingMode: "in-memory-approximate",
    };
  };

  return {
    reserve,
    commit,
    release,
    getStatus,
  };
};

export const budgetTracker = createBudgetTracker();
