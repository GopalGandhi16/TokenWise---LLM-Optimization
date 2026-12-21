import mongoose from "mongoose";

/**
 * TokenWise — Lead Mongoose Model
 *
 * Stores email addresses submitted ONLY when a user voluntarily requests their report.
 *
 * PRIVACY GUARANTEE:
 * - Never returned from public report endpoints (`GET /api/v1/reports/:reportId`).
 * - Unique compound index `{ email, reportId }` prevents duplicate lead records.
 */
const leadSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address."],
      index: true,
    },
    reportId: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 64,
      index: true,
    },
    consent: {
      type: Boolean,
      required: true,
      default: true,
    },
    consentNote: {
      type: String,
      default: "User opted in to receive their TokenWise cost optimization report.",
    },
    emailStatus: {
      type: String,
      enum: ["pending", "sent", "failed", "skipped_unconfigured"],
      default: "pending",
    },
    emailError: {
      type: String,
      default: null,
    },
    providerMessageId: {
      type: String,
      default: null,
    },
    lastEmailAttemptAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

leadSchema.index({ email: 1, reportId: 1 }, { unique: true });

export const Lead = mongoose.models.Lead || mongoose.model("Lead", leadSchema);
