import apiClient from "./apiClient.js";

export const checkApiHealth = async () => {
  const startedAt = performance.now();
  const response = await apiClient.get("/health");
  const latencyMs = Math.round(performance.now() - startedAt);

  return {
    data: response.data,
    statusCode: response.status,
    latencyMs,
  };
};
