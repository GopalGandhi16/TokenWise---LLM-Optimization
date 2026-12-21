import { AppError } from "../utils/appError.js";
import {
  createReportRequestSchema,
  reportIdParamSchema,
} from "../utils/reportSchemas.js";
import { reportService as defaultReportService } from "../services/reports/reportService.js";

export const createReportController = (service = defaultReportService) => {
  const createReport = async (req, res, next) => {
    try {
      const parsed = createReportRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        }));

        throw new AppError(
          details[0]?.message || "Invalid report creation request.",
          400,
          "INVALID_REPORT_INPUT",
          details
        );
      }

      const result = await service.createReport(parsed.data);

      return res.status(result.reused ? 200 : 201).json({
        success: true,
        data: {
          reportId: result.reportId,
          publicUrl: result.publicUrl,
          reused: result.reused,
          report: result.report,
        },
      });
    } catch (error) {
      return next(error);
    }
  };

  const getReportById = async (req, res, next) => {
    try {
      const parsedParams = reportIdParamSchema.safeParse(req.params);
      if (!parsedParams.success) {
        throw new AppError(
          parsedParams.error.issues[0]?.message || "Invalid report ID format.",
          400,
          "INVALID_REPORT_ID"
        );
      }

      const result = await service.getPublicReport(parsedParams.data.reportId);

      return res.status(200).json({
        success: true,
        data: {
          publicUrl: result.publicUrl,
          report: result.report,
        },
      });
    } catch (error) {
      return next(error);
    }
  };

  return { createReport, getReportById };
};

const defaultController = createReportController();
export const createReport = defaultController.createReport;
export const getReportById = defaultController.getReportById;
