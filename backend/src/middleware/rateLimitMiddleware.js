import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

export const aiRateLimiter = rateLimit({
  windowMs: env.aiRateLimitWindowMs,
  limit: env.aiRateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    code: "RATE_LIMIT_EXCEEDED",
    message:
      "Too many AI analysis requests from this client. Please wait a few minutes or enter your workload manually.",
  },
});

export const reportCreateRateLimiter = rateLimit({
  windowMs: env.reportRateLimitWindowMs,
  limit: env.reportRateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    code: "RATE_LIMIT_EXCEEDED",
    message:
      "Too many report creation requests from this client. Please try again in a few minutes.",
  },
});

export const reportReadRateLimiter = rateLimit({
  windowMs: env.reportRateLimitWindowMs,
  limit: env.reportRateLimitMax * 4,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    code: "RATE_LIMIT_EXCEEDED",
    message:
      "Too many report requests from this client. Please wait a moment and retry.",
  },
});

export const leadRateLimiter = rateLimit({
  windowMs: env.leadRateLimitWindowMs,
  limit: env.leadRateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    code: "RATE_LIMIT_EXCEEDED",
    message:
      "Too many email requests from this client. Please wait a few minutes before trying again.",
  },
});
