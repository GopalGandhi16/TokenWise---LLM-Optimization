import { AppError } from "../utils/appError.js";
import { calculateRequestSchema } from "../utils/calculateSchemas.js";
import { calculateWorkloads } from "../services/cost-engine/calculateWorkloads.js";
import { getModelById } from "../config/modelCatalogue.js";
import {
  getModelPricing,
  isModelPricingSupported,
  MODEL_PRICING_LIST,
  PRICING_CURRENCY,
  PRICING_VERIFIED_DATE,
} from "../data/model-pricing/modelPricing.js";

export const calculateCosts = (req, res, next) => {
  try {
    const parsed = calculateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));

      throw new AppError(
        details[0]?.message || "Invalid cost calculation request.",
        400,
        "INVALID_CALCULATION_INPUT",
        details
      );
    }

    // Validate provider-model consistency where model exists in catalogue
    for (let i = 0; i < parsed.data.workloads.length; i += 1) {
      const item = parsed.data.workloads[i];
      const catalogueEntry = getModelById(item.model);
      if (catalogueEntry && catalogueEntry.providerId !== item.provider) {
        throw new AppError(
          `Workload "${item.name}": model "${item.model}" does not belong to provider "${item.provider}".`,
          400,
          "PROVIDER_MODEL_MISMATCH",
          [
            {
              field: `workloads.${i}.model`,
              message: `Expected provider "${catalogueEntry.providerId}" for model "${item.model}".`,
            },
          ]
        );
      }
    }

    const simulationOptions = parsed.data.simulation || {};
    const data = calculateWorkloads(parsed.data.workloads, simulationOptions);

    // If every workload is unsupported, return 422 with clear guidance so callers handle it gracefully
    if (
      data.supportedWorkloadCount === 0 &&
      data.unsupportedWorkloadCount > 0
    ) {
      return res.status(422).json({
        success: false,
        code: "NO_SUPPORTED_MODELS",
        message:
          "None of the submitted workloads use a model with verified official API pricing.",
        data,
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPricingCatalogue = (_req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      currency: PRICING_CURRENCY,
      verifiedAt: PRICING_VERIFIED_DATE,
      totalModels: MODEL_PRICING_LIST.length,
      supportedCount: MODEL_PRICING_LIST.filter((m) =>
        isModelPricingSupported(m.modelId)
      ).length,
      models: MODEL_PRICING_LIST.map((entry) => ({
        provider: entry.provider,
        providerId: entry.providerId,
        modelId: entry.modelId,
        displayName: entry.displayName,
        tier: entry.tier,
        supported: isModelPricingSupported(entry.modelId),
        unsupportedReason: entry.unsupportedReason,
        inputPricePerMillionTokens: entry.inputPricePerMillionTokens,
        outputPricePerMillionTokens: entry.outputPricePerMillionTokens,
        cachedInputPricePerMillionTokens: entry.cachedInputPricePerMillionTokens,
        batchInputPricePerMillionTokens: entry.batchInputPricePerMillionTokens,
        batchOutputPricePerMillionTokens: entry.batchOutputPricePerMillionTokens,
        currency: entry.currency,
        pricingSourceUrl: entry.pricingSourceUrl,
        verifiedAt: entry.verifiedAt,
        pricingNotes: entry.pricingNotes,
      })),
    },
  });
};

export const getModelPricingById = (req, res, next) => {
  try {
    const entry = getModelPricing(req.params.modelId);
    if (!entry) {
      throw new AppError(
        `Model "${req.params.modelId}" not found in pricing catalogue.`,
        404,
        "MODEL_NOT_FOUND"
      );
    }
    return res.status(200).json({
      success: true,
      data: entry,
    });
  } catch (error) {
    return next(error);
  }
};
