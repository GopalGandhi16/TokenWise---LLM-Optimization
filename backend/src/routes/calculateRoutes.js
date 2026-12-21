import { Router } from "express";
import {
  calculateCosts,
  getPricingCatalogue,
} from "../controllers/calculateController.js";

const router = Router();

router.post("/", calculateCosts);
router.get("/pricing", getPricingCatalogue);

export default router;
