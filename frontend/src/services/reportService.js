import apiClient from "./apiClient.js";

/**
 * Saves the current workloads (+ optional simulation options) to MongoDB.
 * The backend always recalculates costs deterministically — frontend prices are never sent.
 */
export const createSavedReport = async (workloads, simulation = null) => {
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

  const response = await apiClient.post("/reports", payload);
  return response.data;
};

/**
 * Fetches a saved public report by its non-guessable report ID.
 * No authentication is required. Private lead emails are never returned.
 */
export const fetchPublicReport = async (reportId) => {
  const response = await apiClient.get(`/reports/${encodeURIComponent(reportId)}`);
  return response.data;
};

/**
 * Voluntarily associates an email address with a saved report and requests delivery via Resend.
 */
export const submitReportLead = async ({ email, reportId, consent }) => {
  const response = await apiClient.post("/leads", {
    email: email.trim(),
    reportId,
    consent: Boolean(consent),
  });
  return response.data;
};
