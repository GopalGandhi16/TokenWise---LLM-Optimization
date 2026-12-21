import { Router } from "express";
import healthRoutes from "./healthRoutes.js";
import analyzeRoutes from "./analyzeRoutes.js";
import calculateRoutes from "./calculateRoutes.js";
import reportRoutes from "./reportRoutes.js";
import leadRoutes from "./leadRoutes.js";

const router = Router();


router.use("/health", healthRoutes);
router.use("/analyze", analyzeRoutes);
router.use("/calculate", calculateRoutes);
router.use("/reports", reportRoutes);
router.use("/leads", leadRoutes);

export default router;
