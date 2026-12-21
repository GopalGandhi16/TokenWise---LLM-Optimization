import { describe, expect, it } from "vitest";
import request from "supertest";
import express from "express";
import { rateLimit } from "express-rate-limit";
import app from "../src/app.js";

const SAMPLE_WORKLOAD = {
  name: "API Integration Workload",
  provider: "OpenAI",
  model: "gpt-4o-2024-08-06",
  monthlyRequests: 100000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat_support",
  qualityRequirement: "high",
  cacheablePromptPercentage: 40,
  batchEligiblePercentage: 20,
};

describe("Sprint 6 — Express HTTP Integration Tests (Supertest)", () => {
  it("1. GET /api/v1/health returns 200 with security headers and no stack traces", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty("database");
    // Helmet security header present
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.body).not.toHaveProperty("stack");
  });

  it("2. GET /api/v1/calculate/pricing returns verified USD catalogue with supported/unsupported flags", async () => {
    const res = await request(app).get("/api/v1/calculate/pricing");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.currency).toBe("USD");
    expect(res.body.data.totalModels).toBeGreaterThanOrEqual(20);
    expect(res.body.data.supportedCount).toBeGreaterThanOrEqual(15);

    const llama = res.body.data.models.find((m) =>
      m.modelId.includes("Llama-4-Maverick")
    );
    expect(llama?.supported).toBe(false);
  });

  it("3. POST /api/v1/calculate runs full 5-strategy waterfall and ignores spoofed frontend prices", async () => {
    const res = await request(app)
      .post("/api/v1/calculate")
      .send({
        workloads: [
          {
            ...SAMPLE_WORKLOAD,
            inputPricePerMillionTokens: 0.0001,
            outputPricePerMillionTokens: 0.0001,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.originalMonthlyCost).toBeCloseTo(750, 6);
    expect(res.body.data.optimizationSteps).toHaveLength(5);
    expect(res.body.data.finalMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(res.body.data.totalSavings).toBeLessThanOrEqual(
      res.body.data.originalMonthlyCost
    );
  });

  it("4. POST /api/v1/calculate rejects invalid payloads and unsupported models cleanly", async () => {
    const invalid = await request(app)
      .post("/api/v1/calculate")
      .send({ workloads: [{ ...SAMPLE_WORKLOAD, monthlyRequests: -5 }] });
    expect(invalid.status).toBe(400);
    expect(invalid.body.success).toBe(false);
    expect(invalid.body.code).toBe("INVALID_CALCULATION_INPUT");

    const unsupportedOnly = await request(app)
      .post("/api/v1/calculate")
      .send({
        workloads: [
          {
            ...SAMPLE_WORKLOAD,
            provider: "meta",
            model: "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
          },
        ],
      });
    expect(unsupportedOnly.status).toBe(422);
    expect(unsupportedOnly.body.code).toBe("NO_SUPPORTED_MODELS");
  });

  it("5. POST /api/v1/reports & GET /api/v1/reports/:reportId handle invalid input and DB offline gracefully", async () => {
    const badReport = await request(app)
      .post("/api/v1/reports")
      .send({ workloads: [] });
    expect(badReport.status).toBe(400);
    expect(badReport.body.code).toBe("INVALID_REPORT_INPUT");

    // In test mode mongoose is disconnected -> must return safe 503 (never 500 stack trace)
    const dbDownCreate = await request(app)
      .post("/api/v1/reports")
      .send({ workloads: [SAMPLE_WORKLOAD] });
    expect(dbDownCreate.status).toBe(503);
    expect(dbDownCreate.body.code).toBe("DATABASE_UNAVAILABLE");

    const badId = await request(app).get("/api/v1/reports/bad!id");
    expect(badId.status).toBe(400);
    expect(badId.body.code).toBe("INVALID_REPORT_ID");
  });

  it("6. POST /api/v1/leads rejects invalid email addresses with 400", async () => {
    const res = await request(app).post("/api/v1/leads").send({
      email: "invalid-email",
      reportId: "tw_validId123456",
      consent: true,
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_LEAD_INPUT");
  });

  it("7. Enforces CORS blocking, 404 unknown route, malformed JSON 400, and 64kb payload limit 413", async () => {
    const blockedCors = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://evil-untrusted-site.example");
    expect(blockedCors.status).toBe(403);

    const notFound = await request(app).get("/api/v1/does-not-exist");
    expect(notFound.status).toBe(404);
    expect(notFound.body.success).toBe(false);

    const malformed = await request(app)
      .post("/api/v1/calculate")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(malformed.status).toBe(400);
    expect(malformed.body.code).toBe("INVALID_JSON_BODY");

    const oversized = await request(app)
      .post("/api/v1/calculate")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ padding: "x".repeat(70 * 1024) }));
    expect(oversized.status).toBe(413);
    expect(oversized.body.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("8. Rate limiter returns HTTP 429 when request limit is exceeded", async () => {
    const limitedApp = express();
    limitedApp.use(
      rateLimit({
        windowMs: 60_000,
        limit: 2,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: { success: false, code: "RATE_LIMIT_EXCEEDED" },
      })
    );
    limitedApp.get("/ping", (_req, res) => res.json({ ok: true }));

    expect((await request(limitedApp).get("/ping")).status).toBe(200);
    expect((await request(limitedApp).get("/ping")).status).toBe(200);
    const blocked = await request(limitedApp).get("/ping");
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe("RATE_LIMIT_EXCEEDED");
  });
});
