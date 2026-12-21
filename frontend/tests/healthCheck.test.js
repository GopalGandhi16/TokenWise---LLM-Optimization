import test from "node:test";
import assert from "node:assert/strict";
import { buildApiUrl, normalizeApiBaseUrl } from "../src/utils/apiUrl.js";
import { getHealthDisplayState } from "../src/utils/healthStatus.js";
import {
  checkApiHealth,
  HEALTH_CHECK_TIMEOUT_MS,
} from "../src/services/healthService.js";

test("normalizeApiBaseUrl guarantees single /api/v1 suffix with no trailing slash", () => {
  assert.equal(
    normalizeApiBaseUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1"
  );
  assert.equal(
    normalizeApiBaseUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1/"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1"
  );
  assert.equal(
    normalizeApiBaseUrl("https://tokenwise-llm-optimization-1.onrender.com"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1"
  );
  assert.equal(
    normalizeApiBaseUrl("https://tokenwise-llm-optimization-1.onrender.com/api"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1"
  );
  assert.equal(
    normalizeApiBaseUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1/health"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1"
  );
  assert.equal(
    normalizeApiBaseUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1/api/v1"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1"
  );
  assert.equal(normalizeApiBaseUrl(""), "http://localhost:5000/api/v1");
  assert.equal(normalizeApiBaseUrl(undefined), "http://localhost:5000/api/v1");
});

test("buildApiUrl joins endpoint paths cleanly without duplicate /api/v1", () => {
  assert.equal(
    buildApiUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1", "/health"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1/health"
  );
  assert.equal(
    buildApiUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1/", "/health"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1/health"
  );
  assert.equal(
    buildApiUrl("https://tokenwise-llm-optimization-1.onrender.com/api/v1", "/api/v1/health"),
    "https://tokenwise-llm-optimization-1.onrender.com/api/v1/health"
  );
});

test("checkApiHealth uses 90s default timeout for Render cold starts", async () => {
  let capturedPath = null;
  let capturedConfig = null;

  const result = await checkApiHealth({
    client: {
      get: async (path, config) => {
        capturedPath = path;
        capturedConfig = config;
        return {
          status: 200,
          data: {
            success: true,
            message: "TokenWise API is running",
            database: "connected",
          },
        };
      },
    },
  });

  assert.equal(HEALTH_CHECK_TIMEOUT_MS, 90_000);
  assert.equal(capturedPath, "/health");
  assert.ok(capturedConfig.timeout <= 90_000 && capturedConfig.timeout >= 89_000);
  assert.equal(result.data.database, "connected");
  assert.equal(result.attempts, 1);
});

test("checkApiHealth retries on transient failures and succeeds when backend wakes up", async () => {
  let calls = 0;
  const retryEvents = [];

  const result = await checkApiHealth({
    timeoutMs: 90_000,
    maxRetries: 2,
    retryDelayMs: 10,
    sleep: async () => {},
    onRetry: (event) => retryEvents.push(event.attempt),
    client: {
      get: async () => {
        calls += 1;
        if (calls === 1) {
          const err = new Error("Bad Gateway");
          err.response = { status: 502 };
          throw err;
        }
        if (calls === 2) {
          const err = new Error("Network Error");
          err.isNetworkError = true;
          throw err;
        }
        return {
          status: 200,
          data: {
            success: true,
            message: "TokenWise API is running",
            database: "connected",
          },
        };
      },
    },
  });

  assert.equal(calls, 3);
  assert.deepEqual(retryEvents, [2, 3]);
  assert.equal(result.attempts, 3);
  assert.equal(result.data.database, "connected");
});

test("checkApiHealth does not retry non-transient 403 CORS errors", async () => {
  let calls = 0;

  await assert.rejects(
    () =>
      checkApiHealth({
        maxRetries: 2,
        sleep: async () => {},
        client: {
          get: async () => {
            calls += 1;
            const err = new Error("CORS policy blocked origin");
            err.response = { status: 403 };
            throw err;
          },
        },
      }),
    /CORS policy blocked origin/
  );

  assert.equal(calls, 1);
});

test("getHealthDisplayState separates backend and MongoDB status and never labels timeout as Unavailable", () => {
  const onlineConnected = getHealthDisplayState({
    status: "online",
    data: { database: "connected" },
  });
  assert.equal(onlineConnected.apiBadge.label, "Online");
  assert.equal(onlineConnected.dbBadge.label, "Connected");

  const onlineDbDown = getHealthDisplayState({
    status: "online",
    data: { database: "disconnected" },
  });
  assert.equal(onlineDbDown.apiBadge.label, "Online");
  assert.equal(onlineDbDown.dbBadge.label, "Disconnected");

  const timedOut = getHealthDisplayState({
    status: "timeout",
    data: null,
  });
  assert.equal(timedOut.apiBadge.label, "Timed Out");
  assert.equal(timedOut.dbBadge.label, "Unknown");
  assert.notEqual(timedOut.dbBadge.label, "Unavailable");

  const offline = getHealthDisplayState({
    status: "offline",
    data: null,
  });
  assert.equal(offline.apiBadge.label, "Offline");
  assert.equal(offline.dbBadge.label, "Unknown");

  const waking = getHealthDisplayState({
    status: "checking",
    attempt: 2,
  });
  assert.equal(waking.apiBadge.label, "Waking up...");
  assert.equal(waking.dbBadge.label, "Checking...");
});
