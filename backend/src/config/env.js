import dotenv from "dotenv";
dotenv.config();

const parseAllowedOrigins = (value) => {
  if (!value) {
    return ["http://localhost:5173"];
  }

  return value
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, "").toLowerCase())
    .filter(Boolean);
};

const parseNonNegativeNumber = (value, fallback) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  allowedOrigins: parseAllowedOrigins(process.env.FRONTEND_URL),
  mongodbUri: process.env.MONGODB_URI || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 15000,
  resendApiKey: process.env.RESEND_API_KEY || "",
  resendFromEmail: process.env.RESEND_FROM_EMAIL || "",
  emailProvider: String(process.env.EMAIL_PROVIDER || "").trim().toLowerCase(),
  gmailUser: process.env.GMAIL_USER || "",
  gmailAppPassword: process.env.GMAIL_APP_PASSWORD || "",
  publicAppUrl: (
    process.env.PUBLIC_APP_URL ||
    parseAllowedOrigins(process.env.FRONTEND_URL)[0] ||
    "http://localhost:5173"
  ).replace(/\/+$/, ""),
  dailyLlmBudgetUsd: parseNonNegativeNumber(process.env.DAILY_LLM_BUDGET_USD, 5),
  aiRateLimitWindowMs: Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  aiRateLimitMax: Number(process.env.AI_RATE_LIMIT_MAX) || 15,
  reportRateLimitWindowMs:
    Number(process.env.REPORT_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  reportRateLimitMax: Number(process.env.REPORT_RATE_LIMIT_MAX) || 30,
  leadRateLimitWindowMs:
    Number(process.env.LEAD_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  leadRateLimitMax: Number(process.env.LEAD_RATE_LIMIT_MAX) || 10,
};

export const GEMINI_PLACEHOLDER_KEY = "your_gemini_api_key";
export const RESEND_PLACEHOLDER_KEY = "your_resend_api_key";
export const RESEND_PLACEHOLDER_FROM = "your_verified_sender_email";
export const GMAIL_PLACEHOLDER_USER = "your_gmail_address@gmail.com";
export const GMAIL_PLACEHOLDER_APP_PASSWORD = "your_gmail_app_password";

export const isGeminiApiKeyConfigured = (apiKey = env.geminiApiKey) => {
  const trimmed = typeof apiKey === "string" ? apiKey.trim() : "";
  return Boolean(trimmed && trimmed !== GEMINI_PLACEHOLDER_KEY);
};

export const isResendConfigured = (
  apiKey = env.resendApiKey,
  fromEmail = env.resendFromEmail
) => {
  const trimmedKey = typeof apiKey === "string" ? apiKey.trim() : "";
  const trimmedFrom = typeof fromEmail === "string" ? fromEmail.trim() : "";
  return Boolean(
    trimmedKey &&
      trimmedKey !== RESEND_PLACEHOLDER_KEY &&
      trimmedFrom &&
      trimmedFrom !== RESEND_PLACEHOLDER_FROM
  );
};

export const isGmailConfigured = (
  gmailUser = env.gmailUser,
  gmailAppPassword = env.gmailAppPassword
) => {
  const trimmedUser = typeof gmailUser === "string" ? gmailUser.trim() : "";
  const trimmedPassword =
    typeof gmailAppPassword === "string" ? gmailAppPassword.trim() : "";
  return Boolean(
    trimmedUser &&
      trimmedUser !== GMAIL_PLACEHOLDER_USER &&
      trimmedPassword &&
      trimmedPassword !== GMAIL_PLACEHOLDER_APP_PASSWORD
  );
};
