import { WORKLOAD_FORM_DEFAULTS } from "./constants.js";

export const FIELD_LABELS = {
  name: "Workload Name",
  provider: "Provider",
  model: "Model",
  monthlyRequests: "Monthly Requests",
  avgInputTokens: "Avg Input Tokens",
  avgOutputTokens: "Avg Output Tokens",
  taskType: "Task Type",
  qualityRequirement: "Quality Requirement",
  cacheablePromptPercentage: "Cacheable Prompt (%)",
  batchEligiblePercentage: "Batch-Eligible (%)",
};

/**
 * Converts a validated /api/v1/analyze response into React Hook Form values.
 *
 * IMPORTANT:
 * - Null numerical and selection values remain empty strings ("") so the UI
 *   asks the user to fill them rather than silently inventing defaults.
 * - Does not save anything automatically.
 */
export const mapExtractionToFormValues = (extractedData = {}) => {
  const toInputValue = (value) =>
    value === null || value === undefined ? "" : value;

  return {
    ...WORKLOAD_FORM_DEFAULTS,
    name: toInputValue(extractedData.name),
    provider: toInputValue(extractedData.provider),
    model: toInputValue(extractedData.model),
    monthlyRequests: toInputValue(extractedData.monthlyRequests),
    avgInputTokens: toInputValue(extractedData.avgInputTokens),
    avgOutputTokens: toInputValue(extractedData.avgOutputTokens),
    taskType: toInputValue(extractedData.taskType),
    qualityRequirement: toInputValue(extractedData.qualityRequirement),
    cacheablePromptPercentage: toInputValue(
      extractedData.cacheablePromptPercentage
    ),
    batchEligiblePercentage: toInputValue(
      extractedData.batchEligiblePercentage
    ),
  };
};

export const getFieldAiStatus = (fieldName, aiMeta) => {
  if (!aiMeta) return null;
  if (aiMeta.missingFields?.includes(fieldName)) return "missing";
  if (aiMeta.inferredFields?.includes(fieldName)) return "inferred";
  return "extracted";
};
