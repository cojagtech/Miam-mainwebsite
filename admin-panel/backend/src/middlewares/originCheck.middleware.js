import { isAllowedOrigin } from "../config/cors.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Second line of CSRF defence next to the SameSite=Strict cookie: a browser request that
// changes data must come from this server or from an allowed admin frontend origin.
export function originCheck(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get("origin");
  if (!origin) return next(); // non-browser client; it can't carry the victim's cookie anyway

  const self = `${req.protocol}://${req.get("host")}`;
  if (origin === self || isAllowedOrigin(origin)) return next();

  next(new ApiError(HTTP_STATUS.FORBIDDEN, MESSAGES.ORIGIN_NOT_ALLOWED));
}
