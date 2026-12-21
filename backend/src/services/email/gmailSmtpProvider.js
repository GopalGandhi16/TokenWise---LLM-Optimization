import nodemailer from "nodemailer";
import { env, isGmailConfigured } from "../../config/env.js";
import { buildReportEmail } from "./reportEmailTemplate.js";

export const GMAIL_SMTP_CONFIG = Object.freeze({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
});

const SENSITIVE_ERROR_PATTERN =
  /(password|app[\s_-]?password|auth|credential|invalid login|username|eauth|535|534|530|smtp\.gmail\.com|badcredentials|webtoken)/i;

const sanitizeSmtpError = (error, secrets = []) => {
  const code = typeof error?.code === "string" ? error.code.toUpperCase() : "";

  if (code === "EAUTH") {
    return "Email delivery failed due to an SMTP authentication error.";
  }
  if (code === "ETIMEDOUT") {
    return "Email delivery timed out while connecting to the SMTP server.";
  }
  if (code === "ECONNECTION" || code === "ESOCKET" || code === "ECONNREFUSED") {
    return "Email delivery failed because the SMTP server could not be reached.";
  }
  if (code === "EENVELOPE") {
    return "Email delivery failed because the sender or recipient address was rejected.";
  }
  if (code === "EMESSAGE") {
    return "Email delivery failed because the message could not be accepted by the SMTP server.";
  }

  const rawMessage =
    typeof error?.message === "string" ? error.message.trim() : "";

  if (!rawMessage) {
    return "Email delivery failed due to an SMTP error.";
  }

  // Never leak credentials, sender email, or raw sensitive SMTP responses
  const containsSecret = secrets.some(
    (secret) => secret && rawMessage.toLowerCase().includes(secret.toLowerCase())
  );

  if (containsSecret || SENSITIVE_ERROR_PATTERN.test(rawMessage)) {
    return "Email delivery failed due to an SMTP provider error.";
  }

  return rawMessage.slice(0, 180);
};

/**
 * TokenWise — Gmail SMTP Email Delivery Provider (Nodemailer)
 *
 * - Uses smtp.gmail.com on port 465 with SSL/TLS (`secure: true`).
 * - Credentials stay strictly on the backend (GMAIL_USER & GMAIL_APP_PASSWORD).
 * - NEVER claims an email was delivered unless SMTP explicitly returns a messageId
 *   without rejecting the recipient.
 * - Uses factory injection (`transporterFactory`) for isolated automated tests.
 * - Sanitizes errors so credentials and sensitive provider details are never exposed.
 */
export const createGmailSmtpProvider = ({
  gmailUser = env.gmailUser,
  gmailAppPassword = env.gmailAppPassword,
  transporterFactory = (config) => nodemailer.createTransport(config),
} = {}) => {
  const sendReportEmail = async ({ to, report, publicReportUrl }) => {
    if (!isGmailConfigured(gmailUser, gmailAppPassword)) {
      return {
        sent: false,
        status: "skipped_unconfigured",
        providerMessageId: null,
        error:
          "Email delivery is not configured on the server yet (missing GMAIL_USER or GMAIL_APP_PASSWORD).",
      };
    }

    const normalizedUser = gmailUser.trim();
    const rawPassword = gmailAppPassword.trim();
    // Gmail App Passwords are often copied as 4 groups separated by spaces
    const normalizedPassword = rawPassword.replace(/\s+/g, "");
    const normalizedRecipient = String(to ?? "").trim().toLowerCase();

    const { subject, html, text } = buildReportEmail({
      report,
      publicReportUrl,
    });

    let transporter = null;
    try {
      transporter = transporterFactory({
        host: GMAIL_SMTP_CONFIG.host,
        port: GMAIL_SMTP_CONFIG.port,
        secure: GMAIL_SMTP_CONFIG.secure,
        auth: {
          user: normalizedUser,
          pass: normalizedPassword,
        },
      });

      const info = await transporter.sendMail({
        from: `TokenWise <${normalizedUser}>`,
        to: normalizedRecipient,
        subject,
        html,
        text,
      });

      const rejectedList = Array.isArray(info?.rejected)
        ? info.rejected.map((addr) => String(addr).trim().toLowerCase())
        : [];
      if (rejectedList.includes(normalizedRecipient)) {
        return {
          sent: false,
          status: "failed",
          providerMessageId: null,
          error: "Email delivery was rejected by the SMTP server.",
        };
      }

      if (Array.isArray(info?.accepted) && info.accepted.length === 0) {
        return {
          sent: false,
          status: "failed",
          providerMessageId: null,
          error: "SMTP server did not accept the recipient address.",
        };
      }

      const messageId =
        typeof info?.messageId === "string" && info.messageId.trim()
          ? info.messageId.trim()
          : null;

      if (!messageId) {
        return {
          sent: false,
          status: "failed",
          providerMessageId: null,
          error: "SMTP server did not confirm delivery with a message ID.",
        };
      }

      return {
        sent: true,
        status: "sent",
        providerMessageId: messageId,
        error: null,
      };
    } catch (error) {
      return {
        sent: false,
        status: "failed",
        providerMessageId: null,
        error: sanitizeSmtpError(error, [
          rawPassword,
          normalizedPassword,
          normalizedUser,
        ]),
      };
    } finally {
      if (typeof transporter?.close === "function") {
        transporter.close();
      }
    }
  };

  return { sendReportEmail };
};
