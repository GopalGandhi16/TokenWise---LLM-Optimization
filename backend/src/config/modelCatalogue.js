/**
 * Server-side mirror of TokenWise's initial supported-model catalogue.
 * Used to strictly validate Gemini extraction output against supported providers,
 * model IDs, task types, and quality tiers.
 *
 * NOTE: Pricing data is intentionally excluded here (planned for Sprint 4).
 */

export const PROVIDERS = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google" },
  { id: "mistral", name: "Mistral" },
  { id: "meta", name: "Meta" },
  { id: "deepseek", name: "DeepSeek" },
];

export const MODELS = [
  // OpenAI
  { id: "gpt-4.1", providerId: "openai", label: "GPT-4.1" },
  { id: "gpt-4.1-mini", providerId: "openai", label: "GPT-4.1 mini" },
  { id: "gpt-4.1-nano", providerId: "openai", label: "GPT-4.1 nano" },
  { id: "o3-mini", providerId: "openai", label: "o3-mini" },
  { id: "gpt-4o-2024-08-06", providerId: "openai", label: "GPT-4o (2024-08-06)" },

  // Anthropic
  { id: "claude-sonnet-4-20250514", providerId: "anthropic", label: "Claude Sonnet 4" },
  { id: "claude-3-7-sonnet-20250219", providerId: "anthropic", label: "Claude 3.7 Sonnet" },
  { id: "claude-3-5-haiku-20241022", providerId: "anthropic", label: "Claude 3.5 Haiku" },

  // Google
  { id: "gemini-4-carbon", providerId: "google", label: "Gemini 4 Carbon" },
  { id: "gemini-4-neon", providerId: "google", label: "Gemini 4 Neon" },
  { id: "gemini-4-hydrogen", providerId: "google", label: "Gemini 4 Hydrogen" },
  { id: "gemini-3.8-flash", providerId: "google", label: "Gemini 3.8 Flash" },
  { id: "gemini-3.5-flash-lite", providerId: "google", label: "Gemini 3.5 Flash-Lite" },

  // Mistral
  { id: "mistral-large-latest", providerId: "mistral", label: "Mistral Large" },
  { id: "mistral-small-latest", providerId: "mistral", label: "Mistral Small" },
  { id: "codestral-latest", providerId: "mistral", label: "Codestral" },

  // Meta
  {
    id: "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
    providerId: "meta",
    label: "Llama 4 Maverick (17B-128E)",
  },
  {
    id: "meta-llama/Llama-4-Scout-17B-16E-Instruct",
    providerId: "meta",
    label: "Llama 4 Scout (17B-16E)",
  },
  {
    id: "meta-llama/Llama-3.3-70B-Instruct",
    providerId: "meta",
    label: "Llama 3.3 70B Instruct",
  },

  // DeepSeek
  { id: "deepseek-chat", providerId: "deepseek", label: "DeepSeek Chat" },
  { id: "deepseek-reasoner", providerId: "deepseek", label: "DeepSeek Reasoner" },
  { id: "deepseek-flash", providerId: "deepseek", label: "DeepSeek Flash" },
];

export const TASK_TYPE_VALUES = [
  "chat_support",
  "summarization",
  "extraction_classification",
  "code_generation",
  "rag_qa",
  "reasoning_analysis",
  "content_generation",
  "other",
];

export const QUALITY_VALUES = ["critical", "high", "balanced", "economy"];

export const resolveProviderId = (value) => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  const match = PROVIDERS.find(
    (provider) =>
      provider.id === normalized || provider.name.toLowerCase() === normalized
  );
  return match ? match.id : null;
};

export const getModelById = (modelId) => {
  if (typeof modelId !== "string") return null;
  const trimmed = modelId.trim();
  return MODELS.find((model) => model.id === trimmed) || null;
};

export const getProviderById = (providerId) =>
  PROVIDERS.find((provider) => provider.id === providerId) || null;
