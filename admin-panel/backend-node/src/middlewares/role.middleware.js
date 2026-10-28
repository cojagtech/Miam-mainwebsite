import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";

// authorize(ROLES.SUPER_ADMIN) — use after `authenticate`, which loads the current role
// from the database on every request, so a role change takes effect immediately.
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return next(new ApiError(HTTP_STATUS.FORBIDDEN, MESSAGES.FORBIDDEN));
    }
    next();
  };
