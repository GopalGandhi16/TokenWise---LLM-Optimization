import { AppError } from "../utils/appError.js";
import { createLeadRequestSchema } from "../utils/reportSchemas.js";
import { leadService as defaultLeadService } from "../services/leads/leadService.js";

export const createLeadController = (service = defaultLeadService) => {
  return async (req, res, next) => {
    try {
      const parsed = createLeadRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        }));

        throw new AppError(
          details[0]?.message || "Invalid lead submission.",
          400,
          "INVALID_LEAD_INPUT",
          details
        );
      }

      const result = await service.submitLead(parsed.data);

      return res.status(result.duplicate ? 200 : 201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  };
};

export const submitLead = createLeadController();
