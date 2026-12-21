import { z } from "zod";
import {
  getModelById,
  QUALITY_VALUES,
  resolveProviderId,
  TASK_TYPE_VALUES,
} from "../config/modelCatalogue.js";

export const WORKLOAD_FIELD_NAMES = [
  "name",
  "provider",
  "model",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "cacheablePromptPercentage",
  "batchEligiblePercentage",
];

export const MAX_DESCRIPTION_LENGTH = 2000;
export const MIN_DESCRIPTION_LENGTH = 10;

export const analyzeRequestSchema = z.object({
  description: z
    .string({ message: "Workload description must be a string." })
    .trim()
    .min(
      MIN_DESCRIPTION_LENGTH,
      `Please provide at least ${MIN_DESCRIPTION_LENGTH} characters describing your workload.`
    )
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
    ),
});

const nullableNumber = (label, { positive = false, min, max, integer = false } = {}) =>
  z
    .union([z.number(), z.null()])
    .refine((value) => value === null || Number.isFinite(value), {
      message: `${label} must be a valid finite number or null.`,
    })
    .refine((value) => value === null || !integer || Number.isInteger(value), {
      message: `${label} must be a whole number or null.`,
    })
    .refine((value) => value === null || !positive || value > 0, {
      message: `${label} must be positive when provided.`,
    })
    .refine((value) => value === null || min === undefined || value >= min, {
      message: `${label} must be at least ${min}.`,
    })
    .refine((value) => value === null || max === undefined || value <= max, {
      message: `${label} must be at most ${max}.`,
    });

const nullableTrimmedString = (maxLength = 120) =>
  z
    .union([z.string(), z.null()])
    .transform((value) => {
      if (value === null) return null;
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed;
    })
    .refine((value) => value === null || value.length <= maxLength, {
      message: `Field must be ${maxLength} characters or fewer.`,
    });

export const geminiWorkloadOutputSchema = z
  .object({
    data: z.object({
      name: nullableTrimmedString(80),
      provider: nullableTrimmedString(60),
      model: nullableTrimmedString(120),
      monthlyRequests: nullableNumber("monthlyRequests", {
        positive: true,
        integer: true,
      }),
      avgInputTokens: nullableNumber("avgInputTokens", {
        min: 0,
        integer: true,
      }),
      avgOutputTokens: nullableNumber("avgOutputTokens", {
        min: 0,
        integer: true,
      }),
      taskType: z
        .union([z.string(), z.null()])
        .transform((value) => (typeof value === "string" ? value.trim() || null : null))
        .refine(
          (value) => value === null || TASK_TYPE_VALUES.includes(value),
          { message: "Unsupported taskType returned by AI model." }
        ),
      qualityRequirement: z
        .union([z.string(), z.null()])
        .transform((value) => (typeof value === "string" ? value.trim() || null : null))
        .refine(
          (value) => value === null || QUALITY_VALUES.includes(value),
          { message: "Unsupported qualityRequirement returned by AI model." }
        ),
      cacheablePromptPercentage: nullableNumber("cacheablePromptPercentage", {
        min: 0,
        max: 100,
      }),
      batchEligiblePercentage: nullableNumber("batchEligiblePercentage", {
        min: 0,
        max: 100,
      }),
    }),
    inferredFields: z.array(z.string()).default([]),
    missingFields: z.array(z.string()).default([]),
    warnings: z.array(z.string()).default([]),
  })
  .superRefine((payload, ctx) => {
    const rawProvider = payload.data.provider;
    const rawModel = payload.data.model;

    let resolvedProviderId = null;
    if (rawProvider !== null) {
      resolvedProviderId = resolveProviderId(rawProvider);
      if (!resolvedProviderId) {
        ctx.addIssue({
          code: "custom",
          path: ["data", "provider"],
          message: `Unsupported provider: "${rawProvider}".`,
        });
      }
    }

    if (rawModel !== null) {
      const modelEntry = getModelById(rawModel);
      if (!modelEntry) {
        ctx.addIssue({
          code: "custom",
          path: ["data", "model"],
          message: `Unsupported model ID: "${rawModel}".`,
        });
      } else if (resolvedProviderId && modelEntry.providerId !== resolvedProviderId) {
        ctx.addIssue({
          code: "custom",
          path: ["data", "model"],
          message: `Model "${rawModel}" does not belong to provider "${resolvedProviderId}".`,
        });
      }
    }
  });

export const normalizeValidatedExtraction = (parsed) => {
  const data = { ...parsed.data };

  if (data.provider !== null) {
    data.provider = resolveProviderId(data.provider);
  }

  // If a valid supported model is present and provider was omitted, derive canonical provider ID
  const inferredSet = new Set(
    parsed.inferredFields.filter((field) => WORKLOAD_FIELD_NAMES.includes(field))
  );

  if (data.model !== null && data.provider === null) {
    const modelEntry = getModelById(data.model);
    if (modelEntry) {
      data.provider = modelEntry.providerId;
      inferredSet.add("provider");
    }
  }

  // Deterministically remove any inferred flag on fields that are actually null
  for (const field of Array.from(inferredSet)) {
    if (data[field] === null) {
      inferredSet.delete(field);
    }
  }

  // Deterministically compute missingFields server-side so UI indicators are always accurate
  const missingFields = WORKLOAD_FIELD_NAMES.filter((field) => data[field] === null);

  const warnings = parsed.warnings
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 10);

  return {
    data,
    inferredFields: Array.from(inferredSet),
    missingFields,
    warnings,
  };
};
