import { env } from "../config/env.js";

export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  error.code = "NOT_FOUND";
  next(error);
};

export const errorHandler = (err, req, res, _next) => {
  // Handle malformed JSON bodies cleanly without leaking parser internals
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      code: "INVALID_JSON_BODY",
      message: "Request body contains invalid JSON.",
    });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      code: "PAYLOAD_TOO_LARGE",
      message: "Request body exceeds the maximum allowed size.",
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const isProduction = env.nodeEnv === "production";

  if (!isProduction && statusCode >= 500 && !err.isOperational) {
    console.error("[API Error]", err.message);
  }

  const response = {
    success: false,
    message:
      statusCode >= 500 && !err.isOperational && isProduction
        ? "Internal server error"
        : err.isOperational || statusCode < 500
          ? err.message || "Request failed"
          : "Internal server error",
  };

  if (err.code) {
    response.code = err.code;
  }

  if (err.isOperational && err.details) {
    response.details = err.details;
  }

  return res.status(statusCode).json(response);
};
