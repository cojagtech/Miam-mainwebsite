import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";

function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err.type === "entity.parse.failed") return new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.INVALID_JSON);
  if (err.type === "entity.too.large") return new ApiError(HTTP_STATUS.PAYLOAD_TOO_LARGE, MESSAGES.BODY_TOO_LARGE);
  return new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, MESSAGES.SERVER_ERROR);
}

// Must be registered last. Express recognises error handlers by their 4 arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const error = toApiError(err);

  if (error.statusCode >= 500) {
    (req.log ?? logger).error({ err, requestId: req.id }, "Unhandled error");
  }
  if (error.details?.retryAfter) res.set("Retry-After", String(error.details.retryAfter));

  res.status(error.statusCode).json({
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    ...(error.details && { details: error.details }),
    requestId: req.id,
    ...(!config.isProd && error.statusCode >= 500 && { stack: err.stack }),
  });
}
