import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import { Lead } from "../../models/Lead.js";
import { Report, toPublicReportDTO } from "../../models/Report.js";
import { emailService as defaultEmailService } from "../email/emailService.js";

export const createLeadService = ({
  LeadModel = Lead,
  ReportModel = Report,
  emailSvc = defaultEmailService,
  publicAppUrl = env.publicAppUrl,
  isDbConnected = () => mongoose.connection.readyState === 1,
} = {}) => {
  const ensureDbConnected = () => {
    if (!isDbConnected()) {
      throw new AppError(
        "Database is currently unavailable. Your report link remains viewable in this session, but email saving cannot run right now.",
        503,
        "DATABASE_UNAVAILABLE"
      );
    }
  };

  const buildPublicUrl = (reportId) =>
    `${publicAppUrl.replace(/\/+$/, "")}/report/${reportId}`;

  const submitLead = async ({ email, reportId, consent }) => {
    ensureDbConnected();

    // Verify associated report exists
    const reportDoc = await ReportModel.findOne({
      reportId,
      status: "active",
    });

    if (!reportDoc) {
      throw new AppError(
        "Associated report was not found. Please generate a report first.",
        404,
        "REPORT_NOT_FOUND"
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const publicReportUrl = buildPublicUrl(reportId);

    // Check for existing lead to avoid duplicate records
    let lead = await LeadModel.findOne({
      email: normalizedEmail,
      reportId,
    });

    const isDuplicate = Boolean(lead);

    if (!lead) {
      lead = await LeadModel.create({
        email: normalizedEmail,
        reportId,
        consent: Boolean(consent),
        emailStatus: "pending",
      });
    } else if (lead.emailStatus === "sent") {
      // Already saved and already delivered successfully — avoid spamming duplicate emails
      return {
        saved: true,
        duplicate: true,
        reportId,
        publicUrl: publicReportUrl,
        emailStatus: "sent",
        emailSent: true,
        message:
          "This report was already sent to that email address. You can still copy and share the public report URL anytime.",
      };
    }

    // Attempt email delivery independently; a failed email NEVER invalidates the saved report
    const delivery = await emailSvc.sendReportEmail({
      to: normalizedEmail,
      report: toPublicReportDTO(reportDoc),
      publicReportUrl,
    });

    lead.emailStatus = delivery.status;
    lead.emailError = delivery.error || null;
    lead.providerMessageId = delivery.providerMessageId || null;
    lead.lastEmailAttemptAt = new Date();
    await lead.save();

    if (delivery.sent) {
      return {
        saved: true,
        duplicate: isDuplicate,
        reportId,
        publicUrl: publicReportUrl,
        emailStatus: "sent",
        emailSent: true,
        message:
          "Report email sent! Check your inbox, or use the copyable public link below.",
      };
    }

    return {
      saved: true,
      duplicate: isDuplicate,
      reportId,
      publicUrl: publicReportUrl,
      emailStatus: delivery.status,
      emailSent: false,
      message:
        delivery.status === "skipped_unconfigured"
          ? "Your request was saved, but email delivery is not configured yet on the server. Your public report link still works below."
          : "Your request was saved, but we could not confirm email delivery right now. Your public report link is still saved and ready to copy.",
    };
  };

  return { submitLead };
};

export const leadService = createLeadService();
