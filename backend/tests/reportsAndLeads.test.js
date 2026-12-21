import { describe, expect, it } from "vitest";
import { createReportService } from "../src/services/reports/reportService.js";
import { createLeadService } from "../src/services/leads/leadService.js";
import {
  createEmailService,
  EMAIL_PROVIDERS,
  resolveEmailProvider,
} from "../src/services/email/emailService.js";
import { GMAIL_SMTP_CONFIG } from "../src/services/email/gmailSmtpProvider.js";
import { createReportController } from "../src/controllers/reportController.js";
import { createLeadController } from "../src/controllers/leadController.js";
import { toPublicReportDTO } from "../src/models/Report.js";
import { buildReportEmail } from "../src/services/email/reportEmailTemplate.js";

const SAMPLE_WORKLOAD = {
  id: "wl-sprint5-1",
  name: "Support Assistant",
  provider: "openai",
  model: "gpt-4o-2024-08-06",
  monthlyRequests: 100000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat_support",
  qualityRequirement: "high",
  cacheablePromptPercentage: 40,
  batchEligiblePercentage: 20,
};

/**
 * In-memory Mongoose-like fake models for fast, isolated, deterministic testing
 * without touching live MongoDB Atlas or consuming external credits.
 */
const createInMemoryReportModel = () => {
  const store = new Map();
  let autoId = 1;

  const wrap = (record) => ({
    ...record,
    toObject: () => ({ ...record }),
  });

  return {
    _store: store,
    findOne: async (query) => {
      for (const item of store.values()) {
        const matchesId = !query.reportId || item.reportId === query.reportId;
        const matchesFp =
          !query.fingerprint || item.fingerprint === query.fingerprint;
        const matchesStatus = !query.status || item.status === query.status;
        if (matchesId && matchesFp && matchesStatus) {
          return wrap(item);
        }
      }
      return null;
    },
    create: async (data) => {
      const record = {
        _id: `mongo_internal_${autoId++}`,
        __v: 0,
        createdAt: new Date("2026-12-20T15:00:00.000Z"),
        updatedAt: new Date("2026-12-20T15:00:00.000Z"),
        ...data,
      };
      store.set(record.reportId, record);
      return wrap(record);
    },
  };
};

const createInMemoryLeadModel = () => {
  const store = new Map();
  let autoId = 1;

  const makeKey = (email, reportId) => `${email}::${reportId}`;
  const wrap = (record) => ({
    ...record,
    save: async function save() {
      const updated = {
        _id: record._id,
        email: this.email,
        reportId: this.reportId,
        consent: this.consent,
        emailStatus: this.emailStatus,
        emailError: this.emailError,
        providerMessageId: this.providerMessageId,
        lastEmailAttemptAt: this.lastEmailAttemptAt,
        createdAt: this.createdAt,
        updatedAt: new Date(),
      };
      store.set(makeKey(updated.email, updated.reportId), updated);
      return this;
    },
  });

  return {
    _store: store,
    findOne: async ({ email, reportId }) => {
      const hit = store.get(makeKey(email, reportId));
      return hit ? wrap(hit) : null;
    },
    create: async (data) => {
      const record = {
        _id: `lead_internal_${autoId++}`,
        emailError: null,
        providerMessageId: null,
        lastEmailAttemptAt: null,
        createdAt: new Date("2026-12-20T15:05:00.000Z"),
        updatedAt: new Date("2026-12-20T15:05:00.000Z"),
        ...data,
      };
      store.set(makeKey(record.email, record.reportId), record);
      return wrap(record);
    },
  };
};

const makeMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

describe("Sprint 5 — Reports, MongoDB Persistence, Lead Capture & Email", () => {
  it("1. creates a report with server-side deterministic calculation and non-guessable ID", async () => {
    const ReportModel = createInMemoryReportModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.example",
      isDbConnected: () => true,
    });
    const controller = createReportController(reportSvc);

    const res = makeMockRes();
    let nextErr = null;

    await controller.createReport(
      {
        body: {
          workloads: [
            {
              ...SAMPLE_WORKLOAD,
              // Spoofed frontend cost/price fields — MUST be stripped & ignored!
              originalMonthlyCost: 1,
              totalSavings: 999999,
              inputPricePerMillionTokens: 0.00001,
            },
          ],
        },
      },
      res,
      (err) => {
        nextErr = err;
      }
    );

    expect(nextErr).toBeNull();
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reportId).toMatch(/^tw_[A-Za-z0-9_-]{12,}$/);
    expect(res.body.data.publicUrl).toBe(
      `https://tokenwise.example/report/${res.body.data.reportId}`
    );
    expect(res.body.data.reused).toBe(false);
    // Verified gpt-4o-2024-08-06 baseline must be $750, NOT spoofed $1!
    expect(res.body.data.report.originalMonthlyCost).toBeCloseTo(750, 6);
    expect(res.body.data.report.modelRecommendations.length).toBeGreaterThan(0);
  });

  it("2. rejects invalid report input via Zod validation", async () => {
    const ReportModel = createInMemoryReportModel();
    const reportSvc = createReportService({
      ReportModel,
      isDbConnected: () => true,
    });
    const controller = createReportController(reportSvc);

    const res = makeMockRes();
    let capturedErr = null;

    await controller.createReport(
      { body: { workloads: [] } },
      res,
      (err) => {
        capturedErr = err;
      }
    );

    expect(capturedErr).toBeTruthy();
    expect(capturedErr.statusCode).toBe(400);
    expect(capturedErr.code).toBe("INVALID_REPORT_INPUT");
    expect(ReportModel._store.size).toBe(0);
  });

  it("3. persists reports and avoids duplicate records for identical inputs", async () => {
    const ReportModel = createInMemoryReportModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "http://localhost:5173",
      isDbConnected: () => true,
    });

    const first = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });
    const second = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    expect(first.reused).toBe(false);
    expect(second.reused).toBe(true);
    expect(second.reportId).toBe(first.reportId);
    expect(ReportModel._store.size).toBe(1);
  });

  it("4. retrieves saved public report cleanly without authentication", async () => {
    const ReportModel = createInMemoryReportModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "http://localhost:5173",
      isDbConnected: () => true,
    });
    const controller = createReportController(reportSvc);

    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    const res = makeMockRes();
    let nextErr = null;
    await controller.getReportById(
      { params: { reportId: created.reportId } },
      res,
      (err) => {
        nextErr = err;
      }
    );

    expect(nextErr).toBeNull();
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.report.reportId).toBe(created.reportId);
    expect(res.body.data.report.originalMonthlyCost).toBeCloseTo(750, 6);
  });

  it("5. returns 404 for non-existent reports and 400 for invalid report IDs", async () => {
    const ReportModel = createInMemoryReportModel();
    const reportSvc = createReportService({
      ReportModel,
      isDbConnected: () => true,
    });
    const controller = createReportController(reportSvc);

    let notFoundErr = null;
    await controller.getReportById(
      { params: { reportId: "tw_missingReportId99" } },
      makeMockRes(),
      (err) => {
        notFoundErr = err;
      }
    );
    expect(notFoundErr.statusCode).toBe(404);
    expect(notFoundErr.code).toBe("REPORT_NOT_FOUND");

    let invalidIdErr = null;
    await controller.getReportById(
      { params: { reportId: "bad id!@#" } },
      makeMockRes(),
      (err) => {
        invalidIdErr = err;
      }
    );
    expect(invalidIdErr.statusCode).toBe(400);
    expect(invalidIdErr.code).toBe("INVALID_REPORT_ID");
  });

  it("6. enforces public report privacy: never exposes emails, _id, __v, or fingerprint", async () => {
    const ReportModel = createInMemoryReportModel();
    const LeadModel = createInMemoryLeadModel();

    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "http://localhost:5173",
      isDbConnected: () => true,
    });
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    const leadSvc = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: {
        sendReportEmail: async () => ({
          sent: true,
          status: "sent",
          providerMessageId: "msg_mock_123",
          error: null,
        }),
      },
      publicAppUrl: "http://localhost:5173",
      isDbConnected: () => true,
    });

    await leadSvc.submitLead({
      email: "private-user@company.com",
      reportId: created.reportId,
      consent: true,
    });

    const publicResult = await reportSvc.getPublicReport(created.reportId);
    const serialized = JSON.stringify(publicResult.report);

    expect(serialized).not.toContain("private-user@company.com");
    expect(publicResult.report).not.toHaveProperty("email");
    expect(publicResult.report).not.toHaveProperty("_id");
    expect(publicResult.report).not.toHaveProperty("__v");
    expect(publicResult.report).not.toHaveProperty("fingerprint");

    // Direct DTO projection check even if someone tried attaching an email field
    const dto = toPublicReportDTO({
      ...publicResult.report,
      _id: "secret_mongo_id",
      fingerprint: "secret_fp",
      email: "leaked@example.com",
    });
    expect(dto).not.toHaveProperty("email");
    expect(dto).not.toHaveProperty("_id");
    expect(dto).not.toHaveProperty("fingerprint");
  });

  it("7. rejects invalid email addresses and missing consent", async () => {
    const controller = createLeadController({
      submitLead: async () => {
        throw new Error("Should not be called on invalid input");
      },
    });

    let badEmailErr = null;
    await controller(
      {
        body: {
          email: "not-an-email",
          reportId: "tw_validReportId123",
          consent: true,
        },
      },
      makeMockRes(),
      (err) => {
        badEmailErr = err;
      }
    );
    expect(badEmailErr.statusCode).toBe(400);
    expect(badEmailErr.code).toBe("INVALID_LEAD_INPUT");

    let noConsentErr = null;
    await controller(
      {
        body: {
          email: "valid@example.com",
          reportId: "tw_validReportId123",
          consent: false,
        },
      },
      makeMockRes(),
      (err) => {
        noConsentErr = err;
      }
    );
    expect(noConsentErr.statusCode).toBe(400);
    expect(noConsentErr.code).toBe("INVALID_LEAD_INPUT");
  });

  it("8. associates lead with the correct report, delivers via mocked Resend, and dedupes retries", async () => {
    const ReportModel = createInMemoryReportModel();
    const LeadModel = createInMemoryLeadModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    let sentCalls = 0;
    const mockEmailService = createEmailService({
      apiKey: "re_mock_test_key",
      fromEmail: "reports@tokenwise.app",
      clientFactory: () => ({
        emails: {
          send: async (payload) => {
            sentCalls += 1;
            expect(payload.to).toEqual(["alex@acme.io"]);
            expect(payload.from).toBe("reports@tokenwise.app");
            expect(payload.html).toContain(created.publicUrl);
            return { data: { id: "email_mock_001" }, error: null };
          },
        },
      }),
    });

    const leadSvc = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: mockEmailService,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    const first = await leadSvc.submitLead({
      email: "Alex@Acme.io",
      reportId: created.reportId,
      consent: true,
    });
    expect(first.saved).toBe(true);
    expect(first.emailSent).toBe(true);
    expect(first.emailStatus).toBe("sent");
    expect(first.reportId).toBe(created.reportId);
    expect(sentCalls).toBe(1);

    // Duplicate submission for same email + report should NOT spam another email
    const second = await leadSvc.submitLead({
      email: "alex@acme.io",
      reportId: created.reportId,
      consent: true,
    });
    expect(second.duplicate).toBe(true);
    expect(second.emailSent).toBe(true);
    expect(sentCalls).toBe(1);
    expect(LeadModel._store.size).toBe(1);
  });

  it("9. handles Resend failures & missing API key gracefully without invalidating the saved report", async () => {
    const ReportModel = createInMemoryReportModel();
    const LeadModel = createInMemoryLeadModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    // Case A: Resend returns an error mentioning secret key (must sanitize + never mark sent)
    const failingEmailSvc = createEmailService({
      apiKey: "re_super_secret_mock",
      fromEmail: "reports@tokenwise.app",
      clientFactory: () => ({
        emails: {
          send: async () => {
            throw new Error("Resend outage for key re_super_secret_mock");
          },
        },
      }),
    });

    const leadSvcFail = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: failingEmailSvc,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    const failedResult = await leadSvcFail.submitLead({
      email: "retry@acme.io",
      reportId: created.reportId,
      consent: true,
    });

    expect(failedResult.saved).toBe(true);
    expect(failedResult.emailSent).toBe(false);
    expect(failedResult.emailStatus).toBe("failed");

    const storedLead = await LeadModel.findOne({
      email: "retry@acme.io",
      reportId: created.reportId,
    });
    expect(storedLead.emailError).not.toContain("re_super_secret_mock");

    // Report MUST still exist and remain publicly accessible
    const fetchedReport = await reportSvc.getPublicReport(created.reportId);
    expect(fetchedReport.report.reportId).toBe(created.reportId);

    // Case B: Resend unconfigured (placeholder/empty) never claims delivered
    const unconfiguredEmailSvc = createEmailService({
      apiKey: "your_resend_api_key",
      fromEmail: "your_verified_sender_email",
    });
    const unconfigDelivery = await unconfiguredEmailSvc.sendReportEmail({
      to: "user@acme.io",
      report: fetchedReport.report,
      publicReportUrl: created.publicUrl,
    });
    expect(unconfigDelivery.sent).toBe(false);
    expect(unconfigDelivery.status).toBe("skipped_unconfigured");
  });

  it("10. fails safely with 503 when MongoDB is disconnected and escapes HTML in email templates", async () => {
    const disconnectedSvc = createReportService({
      ReportModel: createInMemoryReportModel(),
      isDbConnected: () => false,
    });

    await expect(
      disconnectedSvc.createReport({ workloads: [SAMPLE_WORKLOAD] })
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "DATABASE_UNAVAILABLE",
    });

    const email = buildReportEmail({
      report: {
        reportId: "tw_<script>alert(1)</script>",
        currency: "USD",
        originalMonthlyCost: 750,
        finalMonthlyCost: 340.53,
        totalSavings: 409.47,
        technicalSavings: 324.34,
        savingsPercentage: 54.6,
        supportedWorkloadCount: 1,
        efficiencyScore: { score: 36 },
      },
      publicReportUrl: "https://tokenwise.app/report/tw_safe123456",
    });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });
});

describe("Gmail SMTP & Modular Email Provider", () => {
  it("11. delivers report URL via Gmail SMTP with smtp.gmail.com:465 secure=true and confirms messageId", async () => {
    const ReportModel = createInMemoryReportModel();
    const LeadModel = createInMemoryLeadModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    let capturedTransportConfig = null;
    let capturedMailOptions = null;
    let sendCalls = 0;

    const gmailEmailSvc = createEmailService({
      emailProvider: EMAIL_PROVIDERS.GMAIL,
      gmailUser: "tokenwise.sender@gmail.com",
      gmailAppPassword: "abcd efgh ijkl mnop",
      transporterFactory: (config) => {
        capturedTransportConfig = config;
        return {
          sendMail: async (mailOptions) => {
            sendCalls += 1;
            capturedMailOptions = mailOptions;
            return {
              messageId: "<gmail-msg-001@smtp.gmail.com>",
              accepted: [mailOptions.to],
              rejected: [],
            };
          },
          close: () => {},
        };
      },
    });

    const leadSvc = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: gmailEmailSvc,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    const result = await leadSvc.submitLead({
      email: "Recipient@Company.io",
      reportId: created.reportId,
      consent: true,
    });

    expect(result.saved).toBe(true);
    expect(result.emailSent).toBe(true);
    expect(result.emailStatus).toBe("sent");
    expect(result.publicUrl).toBe(created.publicUrl);
    expect(sendCalls).toBe(1);

    expect(capturedTransportConfig).toEqual({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: "tokenwise.sender@gmail.com",
        pass: "abcdefghijklmnop",
      },
    });
    expect(GMAIL_SMTP_CONFIG).toEqual({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
    });
    expect(capturedMailOptions.from).toBe(
      "TokenWise <tokenwise.sender@gmail.com>"
    );
    expect(capturedMailOptions.to).toBe("recipient@company.io");
    expect(capturedMailOptions.html).toContain(created.publicUrl);
    expect(capturedMailOptions.text).toContain(created.publicUrl);

    const storedLead = await LeadModel.findOne({
      email: "recipient@company.io",
      reportId: created.reportId,
    });
    expect(storedLead.emailStatus).toBe("sent");
    expect(storedLead.providerMessageId).toBe(
      "<gmail-msg-001@smtp.gmail.com>"
    );
    expect(storedLead.emailError).toBeNull();
  });

  it("12. handles Gmail SMTP failures safely without leaking credentials or claiming delivery", async () => {
    const ReportModel = createInMemoryReportModel();
    const LeadModel = createInMemoryLeadModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    const rawAppPassword = "wxyz 1234 qwer 5678";
    const strippedAppPassword = "wxyz1234qwer5678";
    const gmailUser = "private.sender@gmail.com";

    // Case A: Raw error echoes password and sender email
    const leakyErrorSvc = createEmailService({
      emailProvider: "gmail",
      gmailUser,
      gmailAppPassword: rawAppPassword,
      transporterFactory: () => ({
        sendMail: async () => {
          throw new Error(
            `535-5.7.8 Invalid login for ${gmailUser} with password ${strippedAppPassword}`
          );
        },
      }),
    });

    const leadSvcFail = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: leakyErrorSvc,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    const failResult = await leadSvcFail.submitLead({
      email: "customer@acme.io",
      reportId: created.reportId,
      consent: true,
    });

    expect(failResult.saved).toBe(true);
    expect(failResult.emailSent).toBe(false);
    expect(failResult.emailStatus).toBe("failed");
    expect(failResult.publicUrl).toBe(created.publicUrl);

    const storedLead = await LeadModel.findOne({
      email: "customer@acme.io",
      reportId: created.reportId,
    });
    expect(storedLead.emailStatus).toBe("failed");
    expect(storedLead.providerMessageId).toBeNull();
    expect(storedLead.emailError).not.toContain(rawAppPassword);
    expect(storedLead.emailError).not.toContain(strippedAppPassword);
    expect(storedLead.emailError).not.toContain(gmailUser);
    expect(storedLead.emailError).not.toContain("535");

    // Case B: EAUTH error code returns safe generic message
    const eauthSvc = createEmailService({
      emailProvider: "gmail",
      gmailUser,
      gmailAppPassword: rawAppPassword,
      transporterFactory: () => ({
        sendMail: async () => {
          const err = new Error("BadCredentials secret details");
          err.code = "EAUTH";
          throw err;
        },
      }),
    });
    const eauthRes = await eauthSvc.sendReportEmail({
      to: "user@acme.io",
      report: created.report,
      publicReportUrl: created.publicUrl,
    });
    expect(eauthRes.sent).toBe(false);
    expect(eauthRes.status).toBe("failed");
    expect(eauthRes.error).not.toContain("BadCredentials");

    // Case C: Missing messageId or rejected recipient never claims sent
    const noMessageIdSvc = createEmailService({
      emailProvider: "gmail",
      gmailUser,
      gmailAppPassword: rawAppPassword,
      transporterFactory: () => ({
        sendMail: async () => ({
          messageId: "",
          accepted: ["user@acme.io"],
          rejected: [],
        }),
      }),
    });
    const noIdRes = await noMessageIdSvc.sendReportEmail({
      to: "user@acme.io",
      report: created.report,
      publicReportUrl: created.publicUrl,
    });
    expect(noIdRes.sent).toBe(false);
    expect(noIdRes.status).toBe("failed");

    const rejectedSvc = createEmailService({
      emailProvider: "gmail",
      gmailUser,
      gmailAppPassword: rawAppPassword,
      transporterFactory: () => ({
        sendMail: async () => ({
          messageId: "<msg-rejected@smtp.gmail.com>",
          accepted: [],
          rejected: ["user@acme.io"],
        }),
      }),
    });
    const rejectedRes = await rejectedSvc.sendReportEmail({
      to: "user@acme.io",
      report: created.report,
      publicReportUrl: created.publicUrl,
    });
    expect(rejectedRes.sent).toBe(false);
    expect(rejectedRes.status).toBe("failed");
  });

  it("13. skips Gmail SMTP cleanly when credentials are missing or placeholders", async () => {
    const ReportModel = createInMemoryReportModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });

    const missingCases = [
      { gmailUser: "", gmailAppPassword: "" },
      { gmailUser: "sender@gmail.com", gmailAppPassword: "" },
      { gmailUser: "", gmailAppPassword: "abcd efgh ijkl mnop" },
      { gmailUser: "sender@gmail.com", gmailAppPassword: "   " },
      {
        gmailUser: "your_gmail_address@gmail.com",
        gmailAppPassword: "your_gmail_app_password",
      },
    ];

    for (const creds of missingCases) {
      let factoryCalled = false;
      const svc = createEmailService({
        emailProvider: "gmail",
        ...creds,
        transporterFactory: () => {
          factoryCalled = true;
          throw new Error("Should not construct transporter when unconfigured");
        },
      });

      const res = await svc.sendReportEmail({
        to: "user@acme.io",
        report: created.report,
        publicReportUrl: created.publicUrl,
      });

      expect(factoryCalled).toBe(false);
      expect(res.sent).toBe(false);
      expect(res.status).toBe("skipped_unconfigured");
      expect(res.providerMessageId).toBeNull();
    }
  });

  it("14. keeps saved report publicly accessible even when Gmail SMTP fails or is unconfigured", async () => {
    const ReportModel = createInMemoryReportModel();
    const LeadModel = createInMemoryLeadModel();
    const reportSvc = createReportService({
      ReportModel,
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    // Report generation succeeds independently even without any email config
    const created = await reportSvc.createReport({
      workloads: [SAMPLE_WORKLOAD],
    });
    expect(created.reportId).toMatch(/^tw_[A-Za-z0-9_-]{12,}$/);

    const leadSvcDown = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: createEmailService({
        emailProvider: "gmail",
        gmailUser: "sender@gmail.com",
        gmailAppPassword: "abcd efgh ijkl mnop",
        transporterFactory: () => ({
          sendMail: async () => {
            const err = new Error("Connection refused");
            err.code = "ECONNREFUSED";
            throw err;
          },
        }),
      }),
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    const failedLead = await leadSvcDown.submitLead({
      email: "still-accessible@acme.io",
      reportId: created.reportId,
      consent: true,
    });
    expect(failedLead.saved).toBe(true);
    expect(failedLead.emailSent).toBe(false);
    expect(failedLead.emailStatus).toBe("failed");
    expect(failedLead.publicUrl).toBe(created.publicUrl);

    const leadSvcUnconfigured = createLeadService({
      LeadModel,
      ReportModel,
      emailSvc: createEmailService({
        emailProvider: "gmail",
        gmailUser: "",
        gmailAppPassword: "",
      }),
      publicAppUrl: "https://tokenwise.app",
      isDbConnected: () => true,
    });

    const unconfigLead = await leadSvcUnconfigured.submitLead({
      email: "no-creds@acme.io",
      reportId: created.reportId,
      consent: true,
    });
    expect(unconfigLead.saved).toBe(true);
    expect(unconfigLead.emailSent).toBe(false);
    expect(unconfigLead.emailStatus).toBe("skipped_unconfigured");
    expect(unconfigLead.publicUrl).toBe(created.publicUrl);

    // Public report remains intact with verified deterministic calculation and zero private leakage
    const publicReport = await reportSvc.getPublicReport(created.reportId);
    expect(publicReport.report.reportId).toBe(created.reportId);
    expect(publicReport.report.originalMonthlyCost).toBeCloseTo(750, 6);
    const serialized = JSON.stringify(publicReport.report);
    expect(serialized).not.toContain("still-accessible@acme.io");
    expect(serialized).not.toContain("no-creds@acme.io");
  });

  it("15. switches cleanly between Gmail SMTP and Resend and rejects unsupported providers", async () => {
    expect(resolveEmailProvider({ emailProvider: "gmail" })).toBe("gmail");
    expect(resolveEmailProvider({ emailProvider: "GMAIL" })).toBe("gmail");
    expect(resolveEmailProvider({ emailProvider: "resend" })).toBe("resend");
    expect(resolveEmailProvider({ emailProvider: "unsupported" })).toBeNull();
    expect(
      resolveEmailProvider({
        apiKey: "re_test_key",
        fromEmail: "reports@tokenwise.app",
      })
    ).toBe("resend");
    expect(
      resolveEmailProvider({
        gmailUser: "sender@gmail.com",
        gmailAppPassword: "abcd efgh ijkl mnop",
      })
    ).toBe("gmail");

    const unsupportedSvc = createEmailService({
      emailProvider: "unsupported",
    });
    const result = await unsupportedSvc.sendReportEmail({
      to: "user@acme.io",
      report: {
        reportId: "tw_providerTest12",
        currency: "USD",
        originalMonthlyCost: 100,
        finalMonthlyCost: 50,
        totalSavings: 50,
        technicalSavings: 40,
        savingsPercentage: 50,
        supportedWorkloadCount: 1,
        efficiencyScore: { score: 50 },
      },
      publicReportUrl: "https://tokenwise.app/report/tw_providerTest12",
    });
    expect(result.sent).toBe(false);
    expect(result.status).toBe("skipped_unconfigured");
  });
});
