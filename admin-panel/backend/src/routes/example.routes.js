// routes/ — maps URL + method -> [middlewares..., controller]. No logic here.
// Real files: index.js (mounts /api/v1), health.routes.js, auth.routes.js, pages.routes.js,
//             content.routes.js, media.routes.js, history.routes.js

import { Router } from "express";
// import { authenticate } from "../middlewares/auth.middleware.js";
// import { validate } from "../middlewares/validate.middleware.js";

const router = Router();
// router.get("/:pageId/:sectionId", authenticate, validate(getSectionSchema), contentController.get);
export default router;
