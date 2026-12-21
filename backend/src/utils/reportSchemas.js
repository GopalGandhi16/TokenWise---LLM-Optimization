import { z } from "zod";
import { calculateRequestSchema } from "./calculateSchemas.js";

export const REPORT_ID_REGEX = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Reuses Sprint 4's strict calculateRequestSchema so report creation
 * NEVER trusts frontend-provided costs, savings, or prices.
 */
export const createReportRequestSchema = calculateRequestSchema;

export const reportIdParamSchema = z.object({
  reportId: z
    .string({ message: "Report ID is required." })
    .trim()
    .regex(REPORT_ID_REGEX, "Invalid report ID format."),
});

export const createLeadRequestSchema = z.object({
  email: z
    .string({ message: "Email address is required." })
    .trim()
    .toLowerCase()
    .min(1, "Email address is required.")
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address."),
  reportId: z
    .string({ message: "Report ID is required." })
    .trim()
    .regex(REPORT_ID_REGEX, "Invalid report ID format."),
  consent: z
    .boolean({ message: "Consent confirmation is required." })
    .refine((value) => value === true, {
      message: "Please confirm you want to receive this report by email.",
    }),
});
