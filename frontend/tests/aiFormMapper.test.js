import test from "node:test";
import assert from "node:assert/strict";
import {
  getFieldAiStatus,
  mapExtractionToFormValues,
} from "../src/utils/aiFormMapper.js";
import { workloadSchema } from "../src/utils/workloadSchema.js";
import { WORKLOAD_FORM_DEFAULTS } from "../src/utils/constants.js";

test("mapExtractionToFormValues populates extracted fields and leaves nulls empty", () => {
  const mapped = mapExtractionToFormValues({
    name: "Customer Support Chatbot",
    provider: "openai",
    model: "gpt-4.1-mini",
    monthlyRequests: 100000,
    avgInputTokens: 1000,
    avgOutputTokens: null,
    taskType: "chat_support",
    qualityRequirement: null,
    cacheablePromptPercentage: null,
    batchEligiblePercentage: 25,
  });

  assert.equal(mapped.name, "Customer Support Chatbot");
  assert.equal(mapped.provider, "openai");
  assert.equal(mapped.model, "gpt-4.1-mini");
  assert.equal(mapped.monthlyRequests, 100000);
  assert.equal(mapped.avgInputTokens, 1000);
  assert.equal(mapped.avgOutputTokens, "");
  assert.equal(mapped.taskType, "chat_support");
  assert.equal(mapped.qualityRequirement, "");
  assert.equal(mapped.cacheablePromptPercentage, "");
  assert.equal(mapped.batchEligiblePercentage, 25);

  // Incomplete extracted data must NOT silently pass final submission validation
  const incompleteValidation = workloadSchema.safeParse(mapped);
  assert.equal(incompleteValidation.success, false);

  // Once the user fills the missing fields, it validates cleanly
  const completedValidation = workloadSchema.safeParse({
    ...mapped,
    avgOutputTokens: 300,
    qualityRequirement: "high",
    cacheablePromptPercentage: 40,
  });
  assert.equal(completedValidation.success, true);
});

test("getFieldAiStatus identifies missing, inferred, and extracted fields", () => {
  const aiMeta = {
    inferredFields: ["name", "taskType"],
    missingFields: ["avgOutputTokens", "qualityRequirement"],
  };

  assert.equal(getFieldAiStatus("name", aiMeta), "inferred");
  assert.equal(getFieldAiStatus("avgOutputTokens", aiMeta), "missing");
  assert.equal(getFieldAiStatus("monthlyRequests", aiMeta), "extracted");
  assert.equal(getFieldAiStatus("name", null), null);
});

test("Manual workload entry defaults + valid user values pass Zod validation", () => {
  const manualEntry = {
    ...WORKLOAD_FORM_DEFAULTS,
    name: "Manual Digest Job",
    provider: "google",
    model: "gemini-3.8-flash",
    monthlyRequests: "12000",
    avgInputTokens: "2000",
    avgOutputTokens: "400",
    taskType: "summarization",
    qualityRequirement: "balanced",
  };

  const result = workloadSchema.safeParse(manualEntry);
  assert.equal(result.success, true);
  assert.equal(result.data.cacheablePromptPercentage, 0);
  assert.equal(result.data.batchEligiblePercentage, 0);
});
