import { GoogleGenAI } from "@google/genai";
import { env, isGeminiApiKeyConfigured } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import {
  geminiWorkloadOutputSchema,
  normalizeValidatedExtraction,
} from "../../utils/aiSchemas.js";
import { budgetTracker as defaultBudgetTracker } from "./budgetTracker.js";
import {
  buildWorkloadExtractionPrompt,
  WORKLOAD_EXTRACTION_RESPONSE_SCHEMA,
  WORKLOAD_EXTRACTION_SYSTEM_INSTRUCTION,
} from "./prompts/workloadExtractionPrompt.js";

const withTimeout = (promise, timeoutMs) => {
  let timeoutHandle;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutHandle = setTimeout(() => {
      const error = new Error("Gemini API request timed out.");
      error.code = "GEMINI_TIMEOUT";
      reject(error);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutHandle);
  });
};

const stripCodeFences = (text) => {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
};

const mapGeminiError = (error) => {
  if (error instanceof AppError) {
    return error;
  }

  if (error?.code === "GEMINI_TIMEOUT" || error?.name === "AbortError") {
    return new AppError(
      "AI analysis timed out. Please try again or enter the workload manually.",
      504,
      "AI_TIMEOUT"
    );
  }

  const status = error?.status || error?.statusCode || error?.response?.status;
  const rawMessage = String(error?.message || "").toLowerCase();

  if (status === 429 || rawMessage.includes("rate limit") || rawMessage.includes("quota")) {
    return new AppError(
      "The AI service rate limit was reached. Please wait a moment and try again.",
      429,
      "AI_RATE_LIMITED"
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes("api key") ||
    rawMessage.includes("api_key_invalid")
  ) {
    return new AppError(
      "AI service authentication failed. Please check the server Gemini API key configuration.",
      502,
      "AI_AUTH_ERROR"
    );
  }

  if (
    rawMessage.includes("fetch failed") ||
    rawMessage.includes("enotfound") ||
    rawMessage.includes("econnrefused") ||
    rawMessage.includes("network")
  ) {
    return new AppError(
      "Unable to reach the Gemini API due to a network issue. Please try again later.",
      502,
      "AI_NETWORK_ERROR"
    );
  }

  return new AppError(
    "Unable to analyze the workload description right now. Please try again or enter values manually.",
    502,
    "AI_UPSTREAM_ERROR"
  );
};

export const createGeminiService = ({
  apiKey = env.geminiApiKey,
  model = env.geminiModel,
  timeoutMs = env.geminiTimeoutMs,
  budgetGuard = defaultBudgetTracker,
  clientFactory = (key) => new GoogleGenAI({ apiKey: key }),
} = {}) => {
  const analyzeWorkloadDescription = async (description) => {
    if (!isGeminiApiKeyConfigured(apiKey)) {
      throw new AppError(
        "Gemini AI extraction is not configured on this server. Add GEMINI_API_KEY in backend/.env or use manual workload entry.",
        503,
        "AI_NOT_CONFIGURED"
      );
    }

    const reservation = budgetGuard.reserve();
    if (!reservation.allowed) {
      throw new AppError(
        reservation.reason === "budget_disabled"
          ? "AI analysis is currently disabled because DAILY_LLM_BUDGET_USD is set to 0."
          : "Daily AI analysis budget limit has been reached. Please use manual entry or try again tomorrow.",
        429,
        "DAILY_BUDGET_EXCEEDED"
      );
    }

    let response;

    try {
      const ai = clientFactory(apiKey);
      const generationPromise = ai.models.generateContent({
        model,
        contents: buildWorkloadExtractionPrompt(description),
        config: {
          systemInstruction: WORKLOAD_EXTRACTION_SYSTEM_INSTRUCTION,
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: WORKLOAD_EXTRACTION_RESPONSE_SCHEMA,
        },
      });

      response = await withTimeout(generationPromise, timeoutMs);
    } catch (error) {
      // Upstream timeout could still have consumed tokens server-side, so charge fallback on timeout
      const chargeFallback = error?.code === "GEMINI_TIMEOUT";
      budgetGuard.release(reservation, { chargeFallback, modelId: model });
      throw mapGeminiError(error);
    }

    // Track usage even if downstream parsing/validation rejects the payload
    budgetGuard.commit(reservation, model, response?.usageMetadata);

    const rawText = response?.text;
    if (typeof rawText !== "string" || !rawText.trim()) {
      throw new AppError(
        "Gemini returned an empty response. Please try again with a clearer description.",
        502,
        "AI_EMPTY_RESPONSE"
      );
    }

    let parsedJson;
    try {
      parsedJson = JSON.parse(stripCodeFences(rawText));
    } catch {
      throw new AppError(
        "Gemini returned invalid JSON that could not be parsed safely.",
        502,
        "AI_INVALID_JSON"
      );
    }

    const validation = geminiWorkloadOutputSchema.safeParse(parsedJson);
    if (!validation.success) {
      const hasUnsupportedCatalogueIssue = validation.error.issues.some((issue) => {
        const msg = issue.message.toLowerCase();
        return (
          msg.includes("unsupported") || msg.includes("does not belong to provider")
        );
      });
      const safeIssues = validation.error.issues.map((issue) => ({
        field: issue.path.join(".") || "output",
        message: issue.message,
      }));

      throw new AppError(
        hasUnsupportedCatalogueIssue
          ? "AI output referenced an unsupported provider or model not in TokenWise's catalogue."
          : "AI output failed server-side schema validation.",
        422,
        hasUnsupportedCatalogueIssue
          ? "AI_UNSUPPORTED_MODEL"
          : "AI_VALIDATION_FAILED",
        safeIssues
      );
    }

    return normalizeValidatedExtraction(validation.data);
  };

  return {
    analyzeWorkloadDescription,
    getBudgetStatus: () => budgetGuard.getStatus(),
  };
};

export const geminiService = createGeminiService();
