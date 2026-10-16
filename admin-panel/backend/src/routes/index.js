import { Router } from "express";
import authRoutes from "./auth.routes.js";
import contentRoutes from "./content.routes.js";
import healthRoutes from "./health.routes.js";
import pagesRoutes from "./pages.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/pages", pagesRoutes);
router.use("/content", contentRoutes);

export default router;

