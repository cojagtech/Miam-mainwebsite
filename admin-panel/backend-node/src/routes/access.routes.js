import { Router } from "express";
import { accessController } from "../controllers/access.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { ROLES } from "../constants/roles.js";
import { listAccountsSchema, updateRoleSchema } from "../validators/access.validator.js";

// Access Requests — super admin only.
const router = Router();

router.use(authenticate, authorize(ROLES.SUPER_ADMIN));

router.get("/accounts", validate(listAccountsSchema), accessController.list);
router.get("/pending-count", accessController.pendingCount);
router.patch("/accounts/:id/role", validate(updateRoleSchema), accessController.updateRole);

export default router;
