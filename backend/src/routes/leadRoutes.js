import { Router } from "express";
import { submitLead } from "../controllers/leadController.js";
import { leadRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();

router.post("/", leadRateLimiter, submitLead);

export default router;
