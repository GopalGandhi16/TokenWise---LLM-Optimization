import test from "node:test";
import assert from "node:assert/strict";
import { createGeminiService } from "../src/services/ai/geminiService.js";
import { createBudgetTracker } from "../src/services/ai/budgetTracker.js";
import { createAnalyzeController } from "../src/controllers/analyzeController.js";

const mockClientReturning = (text, usageMetadata = {
  promptTokenCount: 400,
  candidatesTokenCount: 120,
}) => () => ({
  models: {
    generateContent: async () => ({ text, usageMetadata }),
  },
});

const mockClientThrowing = (error) => () => ({
  models: {
    generateContent: async () => {
      throw error;
    },
  },
});

test("1. Valid Gemini structured response is normalized and returned", async () => {
  const payload = {
    data: {
      name: "Customer Support Chatbot",
      provider: "OpenAI",
      model: "gpt-4.1-mini",
      monthlyRequests: 100000,
      avgInputTokens: 1000,
      avgOutputTokens: null,
      taskType: "chat_support",
      qualityRequirement: null,
      cacheablePromptPercentage: 40,
      batchEligiblePercentage: null,
    },
    inferredFields: ["name", "taskType"],
    missingFields: [],
    warnings: [],
  };

  const service = createGeminiService({
    apiKey: "test-mock-key-not-real",
    model: "gemini-3.5-flash-lite",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientReturning(JSON.stringify(payload)),
  });

  const result = await service.analyzeWorkloadDescription(
    "We use OpenAI gpt-4.1-mini for customer support with 100k monthly requests, 1000 input tokens, and 40% cacheable prompts."
  );

  assert.equal(result.data.provider, "openai");
  assert.equal(result.data.model, "gpt-4.1-mini");
  assert.equal(result.data.monthlyRequests, 100000);
  assert.equal(result.data.avgInputTokens, 1000);
  assert.equal(result.data.avgOutputTokens, null);
  assert.deepEqual(result.inferredFields, ["name", "taskType"]);
  // missingFields is deterministically recomputed server-side
  assert.deepEqual(result.missingFields, [
    "avgOutputTokens",
    "qualityRequirement",
    "batchEligiblePercentage",
  ]);
});

test("2. Invalid Gemini output (negative tokens / >100% / 0 requests) is rejected by Zod", async () => {
  const badPayload = {
    data: {
      name: "Bad Output",
      provider: "openai",
      model: "gpt-4.1",
      monthlyRequests: 0,
      avgInputTokens: -50,
      avgOutputTokens: 200,
      taskType: "chat_support",
      qualityRequirement: "high",
      cacheablePromptPercentage: 150,
      batchEligiblePercentage: 10,
    },
    inferredFields: [],
    missingFields: [],
    warnings: [],
  };

  const service = createGeminiService({
    apiKey: "test-mock-key-not-real",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientReturning(JSON.stringify(badPayload)),
  });

  await assert.rejects(
    () => service.analyzeWorkloadDescription("Valid long enough workload description here."),
    (err) => {
      assert.equal(err.statusCode, 422);
      assert.equal(err.code, "AI_VALIDATION_FAILED");
      assert.ok(Array.isArray(err.details) && err.details.length >= 3);
      return true;
    }
  );
});

test("3. Missing numerical fields remain null and are listed in missingFields", async () => {
  const sparsePayload = {
    data: {
      name: "Ticket Summarizer",
      provider: "google",
      model: "gemini-3.8-flash",
      monthlyRequests: null,
      avgInputTokens: null,
      avgOutputTokens: null,
      taskType: "summarization",
      qualityRequirement: null,
      cacheablePromptPercentage: null,
      batchEligiblePercentage: null,
    },
    inferredFields: ["name", "avgInputTokens"], // avgInputTokens is null -> must be stripped
    missingFields: [],
    warnings: ["Volume metrics were not stated."],
  };

  const service = createGeminiService({
    apiKey: "test-mock-key-not-real",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientReturning(JSON.stringify(sparsePayload)),
  });

  const result = await service.analyzeWorkloadDescription(
    "We summarize tickets using Google gemini-3.8-flash."
  );

  assert.equal(result.data.monthlyRequests, null);
  assert.equal(result.data.avgInputTokens, null);
  assert.equal(result.data.avgOutputTokens, null);
  assert.equal(result.data.cacheablePromptPercentage, null);
  assert.equal(result.data.batchEligiblePercentage, null);
  assert.deepEqual(result.inferredFields, ["name"]);
  assert.ok(result.missingFields.includes("monthlyRequests"));
  assert.ok(result.missingFields.includes("avgInputTokens"));
  assert.ok(result.missingFields.includes("avgOutputTokens"));
});

test("4. Unsupported model or provider-model mismatch is rejected", async () => {
  const unsupportedPayload = {
    data: {
      name: "Legacy Bot",
      provider: "openai",
      model: "gpt-99-nonexistent",
      monthlyRequests: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      taskType: "chat_support",
      qualityRequirement: "balanced",
      cacheablePromptPercentage: null,
      batchEligiblePercentage: null,
    },
    inferredFields: [],
    missingFields: [],
    warnings: [],
  };

  const service = createGeminiService({
    apiKey: "test-mock-key-not-real",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientReturning(JSON.stringify(unsupportedPayload)),
  });

  await assert.rejects(
    () => service.analyzeWorkloadDescription("We use a fake model gpt-99-nonexistent."),
    (err) => {
      assert.equal(err.statusCode, 422);
      assert.equal(err.code, "AI_UNSUPPORTED_MODEL");
      return true;
    }
  );

  const mismatchPayload = {
    ...unsupportedPayload,
    data: {
      ...unsupportedPayload.data,
      provider: "anthropic",
      model: "gpt-4.1-mini",
    },
  };

  const mismatchService = createGeminiService({
    apiKey: "test-mock-key-not-real",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientReturning(JSON.stringify(mismatchPayload)),
  });

  await assert.rejects(
    () => mismatchService.analyzeWorkloadDescription("Anthropic gpt-4.1-mini workload."),
    (err) => {
      assert.equal(err.statusCode, 422);
      assert.equal(err.code, "AI_UNSUPPORTED_MODEL");
      return true;
    }
  );
});

test("5. Invalid JSON and Gemini API failures are handled safely without leaking secrets", async () => {
  const invalidJsonService = createGeminiService({
    apiKey: "super-secret-mock-key",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientReturning("{not valid json"),
  });

  await assert.rejects(
    () => invalidJsonService.analyzeWorkloadDescription("Test description for invalid JSON."),
    (err) => {
      assert.equal(err.statusCode, 502);
      assert.equal(err.code, "AI_INVALID_JSON");
      assert.ok(!err.message.includes("super-secret-mock-key"));
      return true;
    }
  );

  const rateLimitError = new Error("Quota exceeded for super-secret-mock-key");
  rateLimitError.status = 429;
  const rateLimitService = createGeminiService({
    apiKey: "super-secret-mock-key",
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: mockClientThrowing(rateLimitError),
  });

  await assert.rejects(
    () => rateLimitService.analyzeWorkloadDescription("Test description for rate limit."),
    (err) => {
      assert.equal(err.statusCode, 429);
      assert.equal(err.code, "AI_RATE_LIMITED");
      assert.ok(!err.message.includes("super-secret-mock-key"));
      return true;
    }
  );

  const timeoutService = createGeminiService({
    apiKey: "super-secret-mock-key",
    timeoutMs: 25,
    budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    clientFactory: () => ({
      models: {
        generateContent: () => new Promise((resolve) => setTimeout(resolve, 200)),
      },
    }),
  });

  await assert.rejects(
    () => timeoutService.analyzeWorkloadDescription("Test description for timeout."),
    (err) => {
      assert.equal(err.statusCode, 504);
      assert.equal(err.code, "AI_TIMEOUT");
      return true;
    }
  );
});

test("6. Missing or placeholder GEMINI_API_KEY fails safely with 503", async () => {
  for (const key of ["", "   ", "your_gemini_api_key"]) {
    const service = createGeminiService({
      apiKey: key,
      budgetGuard: createBudgetTracker({ dailyBudgetUsd: 5 }),
    });

    await assert.rejects(
      () => service.analyzeWorkloadDescription("Customer support chatbot with 1000 requests."),
      (err) => {
        assert.equal(err.statusCode, 503);
        assert.equal(err.code, "AI_NOT_CONFIGURED");
        return true;
      }
    );
  }
});

test("7. Daily budget guard stops requests when budget is reached and handles missing usageMetadata", async () => {
  const tracker = createBudgetTracker({ dailyBudgetUsd: 0.01 });
  const payload = JSON.stringify({
    data: {
      name: "Budget Test",
      provider: "openai",
      model: "gpt-4.1-mini",
      monthlyRequests: 500,
      avgInputTokens: 100,
      avgOutputTokens: 50,
      taskType: "other",
      qualityRequirement: null,
      cacheablePromptPercentage: null,
      batchEligiblePercentage: null,
    },
    inferredFields: [],
    missingFields: [],
    warnings: [],
  });

  const service = createGeminiService({
    apiKey: "test-mock-key-not-real",
    model: "gemini-3.5-flash-lite",
    budgetGuard: tracker,
    // Pass null to simulate missing usageMetadata and verify conservative fallback estimate
    clientFactory: mockClientReturning(payload, null),
  });

  const first = await service.analyzeWorkloadDescription("First valid workload description.");
  assert.equal(first.data.name, "Budget Test");
  const statusAfterFirst = tracker.getStatus();
  assert.equal(statusAfterFirst.requestCount, 1);
  assert.equal(statusAfterFirst.fallbackEstimateCount, 1);
  assert.ok(statusAfterFirst.estimatedSpentUsd > 0);

  // Remaining budget is now < $0.01 preflight reserve, so next call must stop safely
  await assert.rejects(
    () => service.analyzeWorkloadDescription("Second valid workload description."),
    (err) => {
      assert.equal(err.statusCode, 429);
      assert.equal(err.code, "DAILY_BUDGET_EXCEEDED");
      return true;
    }
  );
});

test("8. Analyze controller validates incoming description length before calling Gemini", async () => {
  let serviceCalled = false;
  const controller = createAnalyzeController({
    analyzeWorkloadDescription: async () => {
      serviceCalled = true;
      return { data: {}, inferredFields: [], missingFields: [], warnings: [] };
    },
  });

  let capturedError = null;
  await controller(
    { body: { description: "short" } },
    {},
    (err) => {
      capturedError = err;
    }
  );

  assert.equal(serviceCalled, false);
  assert.ok(capturedError);
  assert.equal(capturedError.statusCode, 400);
  assert.equal(capturedError.code, "INVALID_INPUT");
});
