import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";

export function notFound(req, res, next) {
  next(new ApiError(HTTP_STATUS.NOT_FOUND, `${MESSAGES.ROUTE_NOT_FOUND}: ${req.method} ${req.originalUrl}`));
}
