// admin-panel/backend/src/routes/pages.routes.js
import { Router } from "express";
import { pagesController } from "../controllers/pages.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

// Page tree and details require admin authentication
router.get("/tree", authenticate, pagesController.getTree);
router.get("/:pageId", authenticate, pagesController.getPage);

export default router;
