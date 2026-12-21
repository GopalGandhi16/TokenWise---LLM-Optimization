import { Resend } from "resend";
import { env, isResendConfigured } from "../../config/env.js";
import { buildReportEmail } from "./reportEmailTemplate.js";

/**
 * TokenWise — Resend Email Delivery Provider
 *
 * - API key stays strictly on the backend.
 * - NEVER claims an email was delivered unless Resend explicitly returns a message ID without error.
 * - Uses factory injection (`clientFactory`) so automated tests mock Resend without real API credits.
 * - Never leaks API keys or sensitive raw errors in returned messages or logs.
 */
export const createResendProvider = ({
  apiKey = env.resendApiKey,
  fromEmail = env.resendFromEmail,
  clientFactory = (key) => new Resend(key),
} = {}) => {
  const sendReportEmail = async ({ to, report, publicReportUrl }) => {
    if (!isResendConfigured(apiKey, fromEmail)) {
      return {
        sent: false,
        status: "skipped_unconfigured",
        providerMessageId: null,
        error:
          "Email delivery is not configured on the server yet (missing RESEND_API_KEY or RESEND_FROM_EMAIL).",
      };
    }

    const { subject, html, text } = buildReportEmail({
      report,
      publicReportUrl,
    });

    try {
      const resend = clientFactory(apiKey.trim());
      const response = await resend.emails.send({
        from: fromEmail.trim(),
        to: [to],
        subject,
        html,
        text,
      });

      if (response?.error) {
        const safeMsg =
          typeof response.error.message === "string"
            ? response.error.message.slice(0, 180)
            : "Email provider rejected the delivery request.";
        return {
          sent: false,
          status: "failed",
          providerMessageId: null,
          error: safeMsg,
        };
      }

      const messageId = response?.data?.id || null;
      if (!messageId) {
        return {
          sent: false,
          status: "failed",
          providerMessageId: null,
          error: "Email provider did not confirm delivery with a message ID.",
        };
      }

      return {
        sent: true,
        status: "sent",
        providerMessageId: messageId,
        error: null,
      };
    } catch (error) {
      const rawMessage =
        typeof error?.message === "string"
          ? error.message
          : "Email delivery failed.";
      // Strip any accidental secret echo
      const sanitized =
        apiKey && rawMessage.includes(apiKey)
          ? "Email delivery failed due to a provider error."
          : rawMessage.slice(0, 180);

      return {
        sent: false,
        status: "failed",
        providerMessageId: null,
        error: sanitized,
      };
    }
  };

  return { sendReportEmail };
};
