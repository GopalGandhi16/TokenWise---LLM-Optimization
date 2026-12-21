import {
  env,
  isGmailConfigured,
  isResendConfigured,
} from "../../config/env.js";
import { createGmailSmtpProvider } from "./gmailSmtpProvider.js";
import { createResendProvider } from "./resendProvider.js";

export const EMAIL_PROVIDERS = Object.freeze({
  GMAIL: "gmail",
  RESEND: "resend",
});

/**
 * Resolves the active email provider from explicit configuration or safe fallback.
 *
 * Precedence:
 * 1. Explicit `emailProvider` (`"gmail"` or `"resend"`)
 * 2. Caller passed provider-specific factory options (preserves backward compatibility)
 * 3. `env.emailProvider`
 * 4. If unset: use `"resend"` when only Resend credentials are configured; otherwise `"gmail"`
 *
 * Returns `null` when an unsupported provider name is explicitly supplied.
 */
export const resolveEmailProvider = (options = {}) => {
  const hasExplicitProvider = options.emailProvider !== undefined;
  const rawProvider = hasExplicitProvider
    ? String(options.emailProvider ?? "").trim().toLowerCase()
    : "";

  if (hasExplicitProvider && rawProvider) {
    if (rawProvider === EMAIL_PROVIDERS.GMAIL) return EMAIL_PROVIDERS.GMAIL;
    if (rawProvider === EMAIL_PROVIDERS.RESEND) return EMAIL_PROVIDERS.RESEND;
    return null;
  }

  const hasResendOverrides =
    options.apiKey !== undefined ||
    options.fromEmail !== undefined ||
    options.clientFactory !== undefined;
  const hasGmailOverrides =
    options.gmailUser !== undefined ||
    options.gmailAppPassword !== undefined ||
    options.transporterFactory !== undefined;

  if (hasResendOverrides && !hasGmailOverrides) {
    return EMAIL_PROVIDERS.RESEND;
  }
  if (hasGmailOverrides && !hasResendOverrides) {
    return EMAIL_PROVIDERS.GMAIL;
  }

  const envProvider = String(env.emailProvider ?? "").trim().toLowerCase();
  if (envProvider) {
    if (envProvider === EMAIL_PROVIDERS.GMAIL) return EMAIL_PROVIDERS.GMAIL;
    if (envProvider === EMAIL_PROVIDERS.RESEND) return EMAIL_PROVIDERS.RESEND;
    return null;
  }

  const apiKey = options.apiKey ?? env.resendApiKey;
  const fromEmail = options.fromEmail ?? env.resendFromEmail;
  const gmailUser = options.gmailUser ?? env.gmailUser;
  const gmailAppPassword = options.gmailAppPassword ?? env.gmailAppPassword;

  if (
    isResendConfigured(apiKey, fromEmail) &&
    !isGmailConfigured(gmailUser, gmailAppPassword)
  ) {
    return EMAIL_PROVIDERS.RESEND;
  }

  return EMAIL_PROVIDERS.GMAIL;
};

/**
 * TokenWise — Modular Transactional Email Delivery Service
 *
 * Switches between Gmail SMTP (Nodemailer) and Resend via `EMAIL_PROVIDER`.
 *
 * STRICT RULES:
 * - Credentials stay strictly on the backend and are never exposed to the frontend.
 * - NEVER claims an email was delivered unless the active provider explicitly confirms success.
 * - Uses provider factory injection so automated tests run without real credentials or network.
 * - Never leaks credentials or sensitive raw provider errors in returned messages or logs.
 */
export const createEmailService = (options = {}) => {
  const provider = resolveEmailProvider(options);

  if (provider === EMAIL_PROVIDERS.RESEND) {
    return createResendProvider({
      apiKey: options.apiKey,
      fromEmail: options.fromEmail,
      clientFactory: options.clientFactory,
    });
  }

  if (provider === EMAIL_PROVIDERS.GMAIL) {
    return createGmailSmtpProvider({
      gmailUser: options.gmailUser,
      gmailAppPassword: options.gmailAppPassword,
      transporterFactory: options.transporterFactory,
    });
  }

  return {
    sendReportEmail: async () => ({
      sent: false,
      status: "skipped_unconfigured",
      providerMessageId: null,
      error: "Unsupported EMAIL_PROVIDER configured on the server.",
    }),
  };
};

export const emailService = createEmailService();
