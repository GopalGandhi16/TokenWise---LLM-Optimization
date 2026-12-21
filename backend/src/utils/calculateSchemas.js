import { z } from "zod";
import {
  QUALITY_VALUES,
  resolveProviderId,
} from "../config/modelCatalogue.js";

const finiteNonNegativeNumber = (label) =>
  z
    .number({ message: `${label} must be a number.` })
    .refine((n) => Number.isFinite(n), {
      message: `${label} must be a finite number.`,
    })
    .refine((n) => n >= 0, {
      message: `${label} cannot be negative.`,
    });

const percentageNumber = (label) =>
  finiteNonNegativeNumber(label).refine((n) => n <= 100, {
    message: `${label} must be between 0 and 100.`,
  });

export const calculateWorkloadItemSchema = z.object({
  id: z.string().trim().max(120).optional(),
  name: z
    .string({ message: "Workload name is required." })
    .trim()
    .min(1, "Workload name is required.")
    .max(120, "Workload name must be 120 characters or fewer."),
  provider: z
    .string({ message: "Provider is required." })
    .trim()
    .min(1, "Provider is required.")
    .transform((val) => resolveProviderId(val) || val.toLowerCase()),
  model: z
    .string({ message: "Model ID is required." })
    .trim()
    .min(1, "Model ID is required.")
    .max(160, "Model ID is too long."),
  monthlyRequests: finiteNonNegativeNumber("monthlyRequests").refine(
    (n) => Number.isInteger(n),
    { message: "monthlyRequests must be a whole number." }
  ),
  avgInputTokens: finiteNonNegativeNumber("avgInputTokens"),
  avgOutputTokens: finiteNonNegativeNumber("avgOutputTokens"),
  taskType: z.string().trim().min(1).max(60).optional().default("other"),
  qualityRequirement: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => QUALITY_VALUES.includes(v), {
      message: `qualityRequirement must be one of: ${QUALITY_VALUES.join(", ")}.`,
    })
    .optional()
    .default("balanced"),
  cacheablePromptPercentage: percentageNumber("cacheablePromptPercentage")
    .optional()
    .default(0),
  batchEligiblePercentage: percentageNumber("batchEligiblePercentage")
    .optional()
    .default(0),
});

export const simulationOptionsSchema = z
  .object({
    isSimulated: z.boolean().optional().default(false),
    modelRoutingPercentage: percentageNumber("modelRoutingPercentage").optional(),
    cacheablePromptPercentage: percentageNumber(
      "cacheablePromptPercentage"
    ).optional(),
    batchEligiblePercentage: percentageNumber(
      "batchEligiblePercentage"
    ).optional(),
    committedDiscountPercentage: percentageNumber(
      "committedDiscountPercentage"
    ).optional(),
    downgradeEligiblePercentage: percentageNumber(
      "downgradeEligiblePercentage"
    ).optional(),
  })
  .strict();

// NOTE: Any pricing fields sent inside request bodies (e.g. inputPricePerMillionTokens)
// are deliberately NOT parsed/accepted by Zod (default strip behavior) so frontend-supplied
// prices are NEVER trusted.
export const calculateRequestSchema = z.object({
  workloads: z
    .array(calculateWorkloadItemSchema, {
      message: "workloads must be an array of workload objects.",
    })
    .min(1, "At least one workload is required.")
    .max(50, "You can calculate up to 50 workloads per request."),
  simulation: simulationOptionsSchema.optional(),
});
