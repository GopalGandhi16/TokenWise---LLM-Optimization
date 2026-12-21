import crypto from "node:crypto";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import { Report, toPublicReportDTO } from "../../models/Report.js";
import { calculateWorkloads } from "../cost-engine/calculateWorkloads.js";
import { getModelById } from "../../config/modelCatalogue.js";

/**
 * Generates a non-guessable, URL-safe public report ID (e.g., `tw_aBc123XyZ987PqRs`).
 * Uses 96 bits of cryptographic randomness via `node:crypto`.
 */
export const generateReportId = () =>
  `tw_${crypto.randomBytes(12).toString("base64url")}`;

/**
 * Builds a deterministic SHA-256 fingerprint of canonical workload inputs + simulation flags
 * so duplicate save requests reuse the existing identical report instead of bloating MongoDB.
 */
export const buildCalculationFingerprint = (workloads, simulation = {}, pricingVerifiedAt = "") => {
  const canonicalWorkloads = workloads
    .map((w) => ({
      name: w.name,
      provider: w.provider,
      model: w.model,
      monthlyRequests: w.monthlyRequests,
      avgInputTokens: w.avgInputTokens,
      avgOutputTokens: w.avgOutputTokens,
      taskType: w.taskType || "other",
      qualityRequirement: w.qualityRequirement || "balanced",
      cacheablePromptPercentage: w.cacheablePromptPercentage ?? 0,
      batchEligiblePercentage: w.batchEligiblePercentage ?? 0,
    }))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

  const canonical = JSON.stringify({
    pricingVerifiedAt,
    workloads: canonicalWorkloads,
    simulation: simulation || {},
  });

  return crypto.createHash("sha256").update(canonical).digest("hex");
};

const extractModelRecommendations = (calculatedData) => {
  const recommendations = [];
  for (const w of calculatedData.workloads || []) {
    const downgrade = w.optimizationSteps?.find(
      (s) => s.strategy === "model_downgrade" && s.targetModel
    );
    const routing = w.optimizationSteps?.find(
      (s) => s.strategy === "smart_model_routing" && s.targetModel
    );

    if (downgrade) {
      recommendations.push({
        workloadName: w.name,
        currentModel: w.model,
        strategy: "model_downgrade",
        recommendedModel: downgrade.targetModel.modelId,
        displayName: downgrade.targetModel.displayName,
        provider: downgrade.targetModel.provider,
        eligibleTrafficPercentage: downgrade.eligibleTrafficPercentage,
        incrementalSavings: downgrade.savings,
        needsVerification: downgrade.needsVerification,
        pricingSourceUrl: downgrade.pricingSourceUrl,
      });
    }

    if (routing) {
      recommendations.push({
        workloadName: w.name,
        currentModel: w.model,
        strategy: "smart_model_routing",
        recommendedModel: routing.targetModel.modelId,
        displayName: routing.targetModel.displayName,
        provider: routing.targetModel.provider,
        eligibleTrafficPercentage: routing.eligibleTrafficPercentage,
        incrementalSavings: routing.savings,
        needsVerification: routing.needsVerification,
        pricingSourceUrl: routing.pricingSourceUrl,
      });
    }
  }
  return recommendations;
};

export const createReportService = ({
  ReportModel = Report,
  calculator = calculateWorkloads,
  publicAppUrl = env.publicAppUrl,
  isDbConnected = () => mongoose.connection.readyState === 1,
} = {}) => {
  const ensureDbConnected = () => {
    if (!isDbConnected()) {
      throw new AppError(
        "Database is currently unavailable. Please configure MONGODB_URI or try again shortly.",
        503,
        "DATABASE_UNAVAILABLE"
      );
    }
  };

  const buildPublicUrl = (reportId) =>
    `${publicAppUrl.replace(/\/+$/, "")}/report/${reportId}`;

  const createReport = async ({ workloads, simulation = {} }) => {
    ensureDbConnected();

    // Validate provider-model consistency
    for (let i = 0; i < workloads.length; i += 1) {
      const item = workloads[i];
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

    // ALWAYS recalculate server-side using Sprint 4 deterministic engine (never trust frontend values)
    const calculated = calculator(workloads, simulation);

    if (
      calculated.supportedWorkloadCount === 0 &&
      calculated.unsupportedWorkloadCount > 0
    ) {
      throw new AppError(
        "None of the submitted workloads use a model with verified official API pricing.",
        422,
        "NO_SUPPORTED_MODELS",
        calculated.unsupportedWorkloads
      );
    }

    const fingerprint = buildCalculationFingerprint(
      workloads,
      simulation,
      calculated.pricingVerifiedAt
    );

    // Avoid duplicate report creation for identical inputs
    const existing = await ReportModel.findOne({
      fingerprint,
      status: "active",
    });

    if (existing) {
      return {
        reportId: existing.reportId,
        publicUrl: buildPublicUrl(existing.reportId),
        reused: true,
        report: toPublicReportDTO(existing),
      };
    }

    const modelRecommendations = extractModelRecommendations(calculated);
    const reportId = generateReportId();

    const doc = await ReportModel.create({
      reportId,
      fingerprint,
      status: "active",
      currency: calculated.currency,
      pricingVerifiedAt: calculated.pricingVerifiedAt,
      isSimulated: calculated.isSimulated,
      simulationOptions:
        simulation && Object.keys(simulation).length > 0 ? simulation : null,
      workloadCount: calculated.workloadCount,
      supportedWorkloadCount: calculated.supportedWorkloadCount,
      unsupportedWorkloadCount: calculated.unsupportedWorkloadCount,
      workloadInputs: workloads,
      originalMonthlyCost: calculated.originalMonthlyCost,
      technicalMonthlyCost: calculated.technicalMonthlyCost,
      technicalSavings: calculated.technicalSavings,
      finalMonthlyCost: calculated.finalMonthlyCost,
      totalSavings: calculated.totalSavings,
      savingsPercentage: calculated.savingsPercentage,
      optimizationOrder: calculated.optimizationOrder,
      optimizationSteps: calculated.optimizationSteps,
      workloads: calculated.workloads,
      unsupportedWorkloads: calculated.unsupportedWorkloads,
      modelRecommendations,
      efficiencyScore: calculated.efficiencyScore,
      pricingSources: calculated.pricingSources,
      globalAssumptions: calculated.globalAssumptions,
      limitations: calculated.limitations,
    });

    return {
      reportId: doc.reportId,
      publicUrl: buildPublicUrl(doc.reportId),
      reused: false,
      report: toPublicReportDTO(doc),
    };
  };

  const getPublicReport = async (reportId) => {
    ensureDbConnected();

    const doc = await ReportModel.findOne({
      reportId,
      status: "active",
    });

    if (!doc) {
      throw new AppError(
        "Report not found. Please check the link or generate a new report.",
        404,
        "REPORT_NOT_FOUND"
      );
    }

    return {
      report: toPublicReportDTO(doc),
      publicUrl: buildPublicUrl(doc.reportId),
    };
  };

  return { createReport, getPublicReport, buildPublicUrl };
};

export const reportService = createReportService();
