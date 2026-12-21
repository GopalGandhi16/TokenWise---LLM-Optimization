import mongoose from "mongoose";

/**
 * TokenWise — Report Mongoose Model
 *
 * Stores immutable, deterministic cost optimization snapshots for shareable public URLs.
 *
 * PRIVACY GUARANTEE:
 * - This collection NEVER stores lead emails or personal information.
 * - Workloads are embedded directly inside the report snapshot so later edits in the
 *   calculator do not mutate historical shared reports.
 */
const reportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 8,
      maxlength: 64,
      index: true,
    },
    fingerprint: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
      index: true,
    },
    currency: {
      type: String,
      required: true,
      default: "USD",
      uppercase: true,
      trim: true,
    },
    pricingVerifiedAt: {
      type: String,
      required: true,
    },
    isSimulated: {
      type: Boolean,
      default: false,
    },
    simulationOptions: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    workloadCount: {
      type: Number,
      required: true,
      min: 0,
    },
    supportedWorkloadCount: {
      type: Number,
      required: true,
      min: 0,
    },
    unsupportedWorkloadCount: {
      type: Number,
      required: true,
      min: 0,
    },
    workloadInputs: {
      type: [mongoose.Schema.Types.Mixed],
      required: true,
      default: [],
    },
    originalMonthlyCost: {
      type: Number,
      required: true,
      min: 0,
    },
    technicalMonthlyCost: {
      type: Number,
      required: true,
      min: 0,
    },
    technicalSavings: {
      type: Number,
      required: true,
      min: 0,
    },
    finalMonthlyCost: {
      type: Number,
      required: true,
      min: 0,
    },
    totalSavings: {
      type: Number,
      required: true,
      min: 0,
    },
    savingsPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    optimizationOrder: {
      type: [String],
      default: [],
    },
    optimizationSteps: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    workloads: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    unsupportedWorkloads: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    modelRecommendations: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    efficiencyScore: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    pricingSources: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    globalAssumptions: {
      type: [String],
      default: [],
    },
    limitations: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

reportSchema.index({ fingerprint: 1, status: 1, createdAt: -1 });
reportSchema.index({ createdAt: -1 });

/**
 * Explicitly projects ONLY safe public fields (strips _id, __v, fingerprint, and any private data).
 */
export const toPublicReportDTO = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;

  return {
    reportId: plain.reportId,
    status: plain.status,
    currency: plain.currency,
    pricingVerifiedAt: plain.pricingVerifiedAt,
    isSimulated: Boolean(plain.isSimulated),
    simulationOptions: plain.simulationOptions || null,
    workloadCount: plain.workloadCount,
    supportedWorkloadCount: plain.supportedWorkloadCount,
    unsupportedWorkloadCount: plain.unsupportedWorkloadCount,
    originalMonthlyCost: plain.originalMonthlyCost,
    technicalMonthlyCost: plain.technicalMonthlyCost,
    technicalSavings: plain.technicalSavings,
    finalMonthlyCost: plain.finalMonthlyCost,
    totalSavings: plain.totalSavings,
    savingsPercentage: plain.savingsPercentage,
    optimizationOrder: plain.optimizationOrder || [],
    optimizationSteps: plain.optimizationSteps || [],
    workloads: plain.workloads || [],
    unsupportedWorkloads: plain.unsupportedWorkloads || [],
    modelRecommendations: plain.modelRecommendations || [],
    efficiencyScore: plain.efficiencyScore || null,
    pricingSources: plain.pricingSources || [],
    globalAssumptions: plain.globalAssumptions || [],
    limitations: plain.limitations || [],
    createdAt: plain.createdAt,
  };
};

export const Report =
  mongoose.models.Report || mongoose.model("Report", reportSchema);
