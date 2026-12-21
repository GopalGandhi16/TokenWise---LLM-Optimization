import apiClient from "./apiClient.js";

export const analyzeWorkloadDescription = async (description) => {
  const response = await apiClient.post(
    "/analyze",
    { description },
    { timeout: 20000 }
  );

  return response.data;
};
