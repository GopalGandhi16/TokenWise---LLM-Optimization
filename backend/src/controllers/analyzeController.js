import { AppError } from "../utils/appError.js";
import { analyzeRequestSchema } from "../utils/aiSchemas.js";
import { geminiService as defaultGeminiService } from "../services/ai/geminiService.js";

export const createAnalyzeController = (service = defaultGeminiService) => {
  return async (req, res, next) => {
    try {
      const parsedRequest = analyzeRequestSchema.safeParse(req.body);
      if (!parsedRequest.success) {
        const safeIssues = parsedRequest.error.issues.map((issue) => ({
          field: issue.path.join(".") || "description",
          message: issue.message,
        }));

        throw new AppError(
          safeIssues[0]?.message || "Invalid workload description.",
          400,
          "INVALID_INPUT",
          safeIssues
        );
      }

      const result = await service.analyzeWorkloadDescription(
        parsedRequest.data.description
      );

      return res.status(200).json({
        success: true,
        data: result.data,
        inferredFields: result.inferredFields,
        missingFields: result.missingFields,
        warnings: result.warnings,
      });
    } catch (error) {
      return next(error);
    }
  };
};

export const analyzeWorkload = createAnalyzeController();
