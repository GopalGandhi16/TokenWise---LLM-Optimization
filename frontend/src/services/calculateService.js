import apiClient from "./apiClient.js";

/**
 * Calls the deterministic backend cost calculation engine.
 * Pricing values are NEVER sent from the frontend or calculated client-side.
 */
export const calculateWorkloadCosts = async (workloads, simulation = null) => {
  const payload = {
    workloads: workloads.map((item) => ({
      id: item.id,
      name: item.name,
      provider: item.provider,
      model: item.model,
      monthlyRequests: Number(item.monthlyRequests),
      avgInputTokens: Number(item.avgInputTokens),
      avgOutputTokens: Number(item.avgOutputTokens),
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      cacheablePromptPercentage: Number(item.cacheablePromptPercentage),
      batchEligiblePercentage: Number(item.batchEligiblePercentage),
    })),
  };

  if (simulation) {
    payload.simulation = simulation;
  }

  try {
    const response = await apiClient.post("/calculate", payload);
    return response.data;
  } catch (error) {
    // Handle 422 NO_SUPPORTED_MODELS cleanly so the Results UI can show unsupported workload reasons
    if (error.response?.data) {
      return error.response.data;
    }
    throw error;
  }
};

/**
 * Formatting-only helper for USD currency display.
 * Performs no business math or pricing calculations.
 */
export const formatUsd = (amount, currency = "USD") => {
  const safe = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const maxDigits = abs > 0 && abs < 0.01 ? 6 : abs > 0 && abs < 1 ? 4 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDigits,
  }).format(safe);
};

export const formatPercent = (value) => {
  const safe = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(1)}%`;
};

export const formatTokens = (value) => {
  const safe = typeof value === "number" && Number.isFinite(value) ? value : 0;
  if (safe >= 1_000_000_000) return `${(safe / 1_000_000_000).toFixed(2)}B`;
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(2)}M`;
  if (safe >= 1_000) return `${(safe / 1_000).toFixed(1)}K`;
  return new Intl.NumberFormat("en-US").format(Math.round(safe));
};
