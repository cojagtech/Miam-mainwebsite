import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";

const NETWORK_ERRORS = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"]);

// Network failures, and Postgres "connection exception" (08xxx) / "operator intervention"
// (57xxx) / "insufficient resources" (53xxx) errors mean the database is down or overloaded.
function isDatabaseUnavailable(err) {
  if (NETWORK_ERRORS.has(err.code)) return true;
  if (/^(08|53|57)/.test(err.code ?? "")) return true;
  return /timeout exceeded when trying to connect|Connection terminated/i.test(err.message ?? "");
}

function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err.type === "entity.parse.failed") return new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.INVALID_JSON);
  if (err.type === "entity.too.large") return new ApiError(HTTP_STATUS.PAYLOAD_TOO_LARGE, MESSAGES.BODY_TOO_LARGE);
  if (isDatabaseUnavailable(err)) return new ApiError(HTTP_STATUS.SERVICE_UNAVAILABLE, MESSAGES.DB_UNAVAILABLE);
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
