// admin-panel/backend/src/routes/pages.routes.js
import { Router } from "express";
import { pagesController } from "../controllers/pages.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { getPageSchema } from "../validators/pages.validator.js";

// Page tree and details — admins and the super admin.
const router = Router();

router.use(authenticate);

router.get("/tree", pagesController.getTree);
router.get("/:pageId", validate(getPageSchema), pagesController.getPage);

export default router;
