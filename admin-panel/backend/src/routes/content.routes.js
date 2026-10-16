// admin-panel/backend/src/routes/content.routes.js
import { Router } from "express";
import { contentController } from "../controllers/content.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  getSectionContentSchema,
  updateSectionContentSchema,
  undoSectionContentSchema,
} from "../validators/content.validator.js";

const router = Router();

// Retrieve parsed [data-cms] fields and undo status for a section
router.get(
  "/:pageId/:sectionId",
  authenticate,
  validate(getSectionContentSchema),
  contentController.getSection
);

// Save updated field values to the section file (atomic patch + single-slot backup)
router.put(
  "/:pageId/:sectionId",
  authenticate,
  validate(updateSectionContentSchema),
  contentController.updateSection
);

// Undo the last change made to a section
router.post(
  "/:pageId/:sectionId/undo",
  authenticate,
  validate(undoSectionContentSchema),
  contentController.undoSection
);

export default router;
