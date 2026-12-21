import { z } from "zod";
import { getModelById, PROVIDERS } from "../data/modelCatalogue.js";
import { QUALITY_VALUES, TASK_TYPE_VALUES } from "./constants.js";

const PROVIDER_IDS = PROVIDERS.map((provider) => provider.id);

const parseNumericInput = (label, { positive = false, min, max, integer = false } = {}) =>
  z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }
      const parsed = Number(value);
      return Number.isNaN(parsed) ? NaN : parsed;
    },
    z
      .number({ message: `${label} must be a valid number.` })
      .refine((num) => Number.isFinite(num), {
        message: `${label} must be a valid finite number.`,
      })
      .refine((num) => !integer || Number.isInteger(num), {
        message: `${label} must be a whole number.`,
      })
      .refine((num) => !positive || num > 0, {
        message: `${label} must be greater than 0.`,
      })
      .refine((num) => min === undefined || num >= min, {
        message: `${label} must be at least ${min}.`,
      })
      .refine((num) => max === undefined || num <= max, {
        message: `${label} must be at most ${max}.`,
      })
  );

export const workloadSchema = z
  .object({
    name: z
      .string({ message: "Workload name is required." })
      .trim()
      .min(1, "Workload name is required.")
      .min(2, "Workload name must be at least 2 characters.")
      .max(80, "Workload name must be 80 characters or fewer."),

    provider: z
      .string({ message: "Please select a provider." })
      .min(1, "Please select a provider.")
      .refine((id) => PROVIDER_IDS.includes(id), {
        message: "Please select a valid provider from the catalogue.",
      }),

    model: z
      .string({ message: "Please select a model." })
      .min(1, "Please select a model."),

    monthlyRequests: parseNumericInput("Monthly requests", {
      positive: true,
      integer: true,
    }),

    avgInputTokens: parseNumericInput("Average input tokens", {
      min: 0,
      integer: true,
    }),

    avgOutputTokens: parseNumericInput("Average output tokens", {
      min: 0,
      integer: true,
    }),

    taskType: z
      .string({ message: "Please select a task type." })
      .min(1, "Please select a task type.")
      .refine((value) => TASK_TYPE_VALUES.includes(value), {
        message: "Please select a valid task type.",
      }),

    qualityRequirement: z
      .string({ message: "Please select a quality requirement." })
      .min(1, "Please select a quality requirement.")
      .refine((value) => QUALITY_VALUES.includes(value), {
        message: "Please select a valid quality requirement.",
      }),

    cacheablePromptPercentage: parseNumericInput("Cacheable prompt percentage", {
      min: 0,
      max: 100,
    }),

    batchEligiblePercentage: parseNumericInput("Batch-eligible percentage", {
      min: 0,
      max: 100,
    }),
  })
  .superRefine((data, ctx) => {
    if (data.provider && data.model) {
      const selectedModel = getModelById(data.model);
      if (!selectedModel || selectedModel.providerId !== data.provider) {
        ctx.addIssue({
          code: "custom",
          path: ["model"],
          message: "Selected model does not belong to the chosen provider.",
        });
      }
    }
  });
