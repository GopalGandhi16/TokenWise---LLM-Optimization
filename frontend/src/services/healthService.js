import apiClient from "./apiClient.js";

export const HEALTH_CHECK_TIMEOUT_MS = 90_000;
export const HEALTH_CHECK_MAX_RETRIES = 2;
export const HEALTH_CHECK_RETRY_DELAY_MS = 2_000;
const MIN_RETRY_BUDGET_MS = 5_000;

const TRANSIENT_HTTP_STATUSES = new Set([502, 503, 504]);

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const isTimeoutError = (error) =>
  Boolean(
    error?.isTimeout ||
      error?.code === "ECONNABORTED" ||
      error?.code === "ETIMEDOUT"
  );

export const isTransientHealthError = (error) => {
  if (!error) return false;

  const status = error.response?.status;
  if (typeof status === "number") {
    return TRANSIENT_HTTP_STATUSES.has(status);
  }

  return Boolean(
    isTimeoutError(error) ||
      error.isNetworkError ||
      error.message === "Network Error"
  );
};

/**
 * Calls `GET /health` against the configured backend with a generous cold-start
 * timeout budget (90s default for Render Free instances) and safe retries for
 * transient network / gateway / timeout failures.
 */
export const checkApiHealth = async ({
  client = apiClient,
  timeoutMs = HEALTH_CHECK_TIMEOUT_MS,
  maxRetries = HEALTH_CHECK_MAX_RETRIES,
  retryDelayMs = HEALTH_CHECK_RETRY_DELAY_MS,
  sleep = defaultSleep,
  onRetry = null,
} = {}) => {
  const startedAt = performance.now();
  const deadline = Date.now() + timeoutMs;

  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (attempt > 1 && remainingMs <= 0) {
      break;
    }

    const requestTimeout = Math.max(1_000, remainingMs);

    try {
      const response = await client.get("/health", {
        timeout: requestTimeout,
      });
      const latencyMs = Math.round(performance.now() - startedAt);

      return {
        data: response.data,
        statusCode: response.status,
        latencyMs,
        attempts: attempt,
      };
    } catch (error) {
      lastError = error;

      const canRetry =
        attempt <= maxRetries &&
        isTransientHealthError(error) &&
        deadline - Date.now() > MIN_RETRY_BUDGET_MS;

      if (!canRetry) {
        throw error;
      }

      const backoffMs = Math.min(
        retryDelayMs * attempt,
        Math.max(0, deadline - Date.now() - MIN_RETRY_BUDGET_MS)
      );

      onRetry?.({
        attempt: attempt + 1,
        maxAttempts: maxRetries + 1,
        error,
      });

      if (backoffMs > 0) {
        await sleep(backoffMs);
      }
    }
  }

  throw lastError || new Error("Request timed out while contacting the TokenWise API.");
};
