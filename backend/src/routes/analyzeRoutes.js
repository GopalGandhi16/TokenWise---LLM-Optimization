import { Router } from "express";
import { analyzeWorkload } from "../controllers/analyzeController.js";
import { aiRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();

router.post("/", aiRateLimiter, analyzeWorkload);

export default router;
