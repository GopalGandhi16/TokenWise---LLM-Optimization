import { normalizeApiBaseUrl } from "./apiUrl.js";

export const APP_NAME = "TokenWise";
export const APP_TAGLINE = "LLM API Cost Optimization Platform";
export const SPRINT_LABEL = "Sprint 6 — Production Ready";

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env?.VITE_API_URL);

export const STORAGE_KEYS = {
  WORKLOADS: "tokenwise_workloads_v1",
};

export const TASK_TYPES = [
  {
    value: "chat_support",
    label: "Customer Chat / Support",
    description: "Interactive Q&A, helpdesk replies, or conversational assistants.",
  },
  {
    value: "summarization",
    label: "Summarization & Digest",
    description: "Condensing articles, tickets, transcripts, or long documents.",
  },
  {
    value: "extraction_classification",
    label: "Extraction & Classification",
    description: "Structured JSON extraction, tagging, routing, or moderation.",
  },
  {
    value: "code_generation",
    label: "Code Generation & Review",
    description: "Autocomplete, PR review, refactoring, or debugging helpers.",
  },
  {
    value: "rag_qa",
    label: "RAG / Document Q&A",
    description: "Answering questions grounded in retrieved internal context.",
  },
  {
    value: "reasoning_analysis",
    label: "Complex Reasoning & Analysis",
    description: "Multi-step planning, math, research synthesis, or policy checks.",
  },
  {
    value: "content_generation",
    label: "Content & Copy Generation",
    description: "Drafting emails, product descriptions, or marketing assets.",
  },
  {
    value: "other",
    label: "Other / Custom",
    description: "Workloads that do not fit the standard categories above.",
  },
];

export const QUALITY_REQUIREMENTS = [
  {
    value: "critical",
    label: "Mission-Critical",
    description: "Highest accuracy and reliability required; minimal tolerance for error.",
  },
  {
    value: "high",
    label: "High",
    description: "Strong reasoning and consistency matter for user-facing outputs.",
  },
  {
    value: "balanced",
    label: "Balanced",
    description: "Good everyday quality with room to trade off latency or model tier.",
  },
  {
    value: "economy",
    label: "Best-Effort / Economy",
    description: "Simple or easily verified outputs where lower complexity is acceptable.",
  },
];

export const TASK_TYPE_VALUES = TASK_TYPES.map((item) => item.value);
export const QUALITY_VALUES = QUALITY_REQUIREMENTS.map((item) => item.value);

export const getTaskTypeLabel = (value) =>
  TASK_TYPES.find((item) => item.value === value)?.label || value;

export const getQualityLabel = (value) =>
  QUALITY_REQUIREMENTS.find((item) => item.value === value)?.label || value;

/**
 * Explicit blank/default values for a new workload form.
 * Business metrics (requests, tokens, provider, model) are intentionally left
 * empty so users enter their own real workload data rather than hidden assumptions.
 */
export const WORKLOAD_FORM_DEFAULTS = {
  name: "",
  provider: "",
  model: "",
  monthlyRequests: "",
  avgInputTokens: "",
  avgOutputTokens: "",
  taskType: "",
  qualityRequirement: "",
  cacheablePromptPercentage: 0,
  batchEligiblePercentage: 0,
};
