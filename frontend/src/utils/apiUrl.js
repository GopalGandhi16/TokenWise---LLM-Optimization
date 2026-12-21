export const DEFAULT_API_BASE_URL = "http://localhost:5000/api/v1";

/**
 * Normalizes a configured API base URL so endpoints like `/health` always resolve
 * to `<origin>/api/v1/health` with no missing prefix, duplicate `/api/v1`, or
 * trailing slash issues.
 */
export const normalizeApiBaseUrl = (rawUrl) => {
  const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!trimmed) {
    return DEFAULT_API_BASE_URL;
  }

  let cleaned = trimmed.replace(/\/+$/, "");

  // Strip a trailing `/health` if someone pasted the full health endpoint URL
  if (/\/health$/i.test(cleaned)) {
    cleaned = cleaned.replace(/\/health$/i, "");
  }

  // Collapse duplicated `/api/v1` segments (e.g. `/api/v1/api/v1`)
  cleaned = cleaned.replace(/(\/api\/v1)+$/i, "/api/v1");

  if (/\/api\/v1$/i.test(cleaned)) {
    return cleaned;
  }

  if (/\/api$/i.test(cleaned)) {
    return `${cleaned}/v1`;
  }

  return `${cleaned}/api/v1`;
};

/**
 * Joins a base API URL and relative endpoint path with a single slash,
 * preventing duplicate `/api/v1` prefixes or double slashes.
 */
export const buildApiUrl = (baseUrl, path = "") => {
  const normalizedBase = normalizeApiBaseUrl(baseUrl);
  const trimmedPath = typeof path === "string" ? path.trim() : "";
  if (!trimmedPath) {
    return normalizedBase;
  }

  let normalizedPath = trimmedPath.startsWith("/")
    ? trimmedPath
    : `/${trimmedPath}`;

  if (/^\/api\/v1(\/|$)/i.test(normalizedPath)) {
    normalizedPath = normalizedPath.replace(/^\/api\/v1/i, "");
  }

  if (!normalizedPath || normalizedPath === "/") {
    return normalizedBase;
  }

  return `${normalizedBase}${normalizedPath}`;
};
