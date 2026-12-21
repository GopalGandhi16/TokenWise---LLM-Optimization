import { Router } from "express";
import { createReport, getReportById } from "../controllers/reportController.js";
import {
  reportCreateRateLimiter,
  reportReadRateLimiter,
} from "../middleware/rateLimitMiddleware.js";

const router = Router();

router.post("/", reportCreateRateLimiter, createReport);
router.get("/:reportId", reportReadRateLimiter, getReportById);

export default router;
