/**
 * TokenWise — Centralized LLM Provider & Model Catalogue
 *
 * NOTE:
 * - This is an initial supported-model list for Sprint 2 workload modeling.
 * - Pricing data is intentionally excluded and kept separate (planned for Sprint 4).
 * - Model IDs correspond to verified provider API identifiers / standard Hub paths.
 * - Add or retire entries here without modifying form components.
 */

export const CATALOGUE_METADATA = {
  version: "0.1.0-initial",
  status: "initial-supported-list",
  note: "Initial supported-model list. Metadata only — pricing records will be joined by model ID in Sprint 4.",
};

export const PROVIDERS = [
  {
    id: "openai",
    name: "OpenAI",
    description: "General-purpose, long-context, multimodal, and reasoning models.",
    apiStyle: "OpenAI REST API",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Claude models built for coding, nuanced writing, and reliable instruction following.",
    apiStyle: "Anthropic Messages API",
  },
  {
    id: "google",
    name: "Google",
    description: "Gemini models spanning deep reasoning, everyday multimodal tasks, and low-latency flash tiers.",
    apiStyle: "Google Gen AI SDK",
  },
  {
    id: "mistral",
    name: "Mistral",
    description: "High-efficiency general and code-specialized models from Mistral AI.",
    apiStyle: "Mistral REST API",
  },
  {
    id: "meta",
    name: "Meta",
    description: "Open-weights Llama models deployed via managed inference providers or self-hosting.",
    apiStyle: "OpenAI-Compatible / Cloud Inference",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "General chat, reasoning, and fast inference models via the DeepSeek API.",
    apiStyle: "DeepSeek REST API",
  },
];

export const MODELS = [
  // OpenAI (5 models)
  {
    id: "gpt-4.1",
    providerId: "openai",
    label: "GPT-4.1",
    category: "Flagship",
    contextWindow: "1M tokens",
    summary: "Long-context model tuned for coding and precise instruction following.",
  },
  {
    id: "gpt-4.1-mini",
    providerId: "openai",
    label: "GPT-4.1 mini",
    category: "Balanced",
    contextWindow: "1M tokens",
    summary: "Smaller, lower-latency variant of the GPT-4.1 family.",
  },
  {
    id: "gpt-4.1-nano",
    providerId: "openai",
    label: "GPT-4.1 nano",
    category: "Lightweight",
    contextWindow: "1M tokens",
    summary: "Compact model suited for fast classification, extraction, and routing.",
  },
  {
    id: "o3-mini",
    providerId: "openai",
    label: "o3-mini",
    category: "Reasoning",
    contextWindow: "200K tokens",
    summary: "Reasoning-focused model designed for math, coding, and multi-step logic.",
  },
  {
    id: "gpt-4o-2024-08-06",
    providerId: "openai",
    label: "GPT-4o (2024-08-06)",
    category: "Multimodal",
    contextWindow: "128K tokens",
    summary: "Pinned multimodal snapshot supporting structured outputs.",
  },

  // Anthropic (3 models)
  {
    id: "claude-sonnet-4-20250514",
    providerId: "anthropic",
    label: "Claude Sonnet 4",
    category: "Flagship",
    contextWindow: "200K tokens",
    summary: "Dated snapshot for complex reasoning, coding, and agentic workflows.",
  },
  {
    id: "claude-3-7-sonnet-20250219",
    providerId: "anthropic",
    label: "Claude 3.7 Sonnet",
    category: "Reasoning",
    contextWindow: "200K tokens",
    summary: "Dated snapshot supporting extended step-by-step problem solving.",
  },
  {
    id: "claude-3-5-haiku-20241022",
    providerId: "anthropic",
    label: "Claude 3.5 Haiku",
    category: "Fast",
    contextWindow: "200K tokens",
    summary: "High-speed model suited for responsive chat and high-throughput tasks.",
  },

  // Google (5 models)
  {
    id: "gemini-4-carbon",
    providerId: "google",
    label: "Gemini 4 Carbon",
    category: "Reasoning",
    contextWindow: "1M tokens",
    summary: "Deep reasoning model for complex engineering, science, and multimodal analysis.",
  },
  {
    id: "gemini-4-neon",
    providerId: "google",
    label: "Gemini 4 Neon",
    category: "Flagship",
    contextWindow: "1M tokens",
    summary: "Frontier intelligence tuned for fast, end-to-end engineering and science workflows.",
  },
  {
    id: "gemini-4-hydrogen",
    providerId: "google",
    label: "Gemini 4 Hydrogen",
    category: "Balanced",
    contextWindow: "1M tokens",
    summary: "Efficient model for everyday coding, multimodal, and agentic workloads.",
  },
  {
    id: "gemini-3.8-flash",
    providerId: "google",
    label: "Gemini 3.8 Flash",
    category: "Fast",
    contextWindow: "Provider default",
    summary: "Low-latency model aimed at high-frequency production requests.",
  },
  {
    id: "gemini-3.5-flash-lite",
    providerId: "google",
    label: "Gemini 3.5 Flash-Lite",
    category: "Lightweight",
    contextWindow: "Provider default",
    summary: "Ultra-lightweight option for repetitive extraction and classification.",
  },

  // Mistral (3 models)
  {
    id: "mistral-large-latest",
    providerId: "mistral",
    label: "Mistral Large",
    category: "Flagship",
    contextWindow: "Provider default",
    summary: "Flagship general-purpose alias for reasoning, coding, and multilingual tasks.",
  },
  {
    id: "mistral-small-latest",
    providerId: "mistral",
    label: "Mistral Small",
    category: "Fast",
    contextWindow: "Provider default",
    summary: "Low-latency alias built for high-throughput, simpler prompts.",
  },
  {
    id: "codestral-latest",
    providerId: "mistral",
    label: "Codestral",
    category: "Code",
    contextWindow: "Provider default",
    summary: "Specialized alias tailored for code generation, refactoring, and FIM.",
  },

  // Meta (3 models)
  {
    id: "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
    providerId: "meta",
    label: "Llama 4 Maverick (17B-128E)",
    category: "Flagship",
    contextWindow: "Provider dependent",
    summary: "Open-weights MoE instruction model (17B active, 128 experts).",
  },
  {
    id: "meta-llama/Llama-4-Scout-17B-16E-Instruct",
    providerId: "meta",
    label: "Llama 4 Scout (17B-16E)",
    category: "Balanced",
    contextWindow: "Provider dependent",
    summary: "Open-weights MoE instruction model (17B active, 16 experts).",
  },
  {
    id: "meta-llama/Llama-3.3-70B-Instruct",
    providerId: "meta",
    label: "Llama 3.3 70B Instruct",
    category: "General",
    contextWindow: "Provider dependent",
    summary: "Widely supported 70B instruction-tuned model on Hugging Face and managed hosts.",
  },

  // DeepSeek (3 models)
  {
    id: "deepseek-chat",
    providerId: "deepseek",
    label: "DeepSeek Chat",
    category: "General",
    contextWindow: "Provider default",
    summary: "General-purpose conversational and instruction model alias.",
  },
  {
    id: "deepseek-reasoner",
    providerId: "deepseek",
    label: "DeepSeek Reasoner",
    category: "Reasoning",
    contextWindow: "Provider default",
    summary: "Reasoning model alias with chain-of-thought thinking mode.",
  },
  {
    id: "deepseek-flash",
    providerId: "deepseek",
    label: "DeepSeek Flash",
    category: "Fast",
    contextWindow: "Provider default",
    summary: "Fast inference tier alias listed in DeepSeek's API documentation.",
  },
];

export const getProviderById = (providerId) =>
  PROVIDERS.find((provider) => provider.id === providerId) || null;

export const getModelsByProvider = (providerId) =>
  MODELS.filter((model) => model.providerId === providerId);

export const getModelById = (modelId) =>
  MODELS.find((model) => model.id === modelId) || null;
