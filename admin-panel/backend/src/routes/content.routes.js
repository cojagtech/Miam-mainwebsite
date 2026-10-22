import { Router } from "express";
import { contentController } from "../controllers/content.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  getSectionContentSchema,
  historySchema,
  restoreSchema,
  updateSectionContentSchema,
} from "../validators/content.validator.js";

// Editing website content — admins and the super admin.
const router = Router();

router.use(authenticate);

router.get("/:pageId/:sectionId", validate(getSectionContentSchema), contentController.getSection);
router.patch("/:pageId/:sectionId", validate(updateSectionContentSchema), contentController.updateSection);
router.get("/:pageId/:sectionId/history", validate(historySchema), contentController.listHistory);
router.post("/:pageId/:sectionId/history/:backupId/restore", validate(restoreSchema), contentController.restoreVersion);

export default router;
