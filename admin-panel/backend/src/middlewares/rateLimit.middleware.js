import { rateLimit } from "express-rate-limit";
import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";

const { windowMs, otpRequest, otpVerify } = config.rateLimit;

function limiter(limit, message = MESSAGES.TOO_MANY_REQUESTS) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler(req, res, next) {
      const resetAt = req.rateLimit?.resetTime?.getTime() ?? Date.now() + windowMs;
      const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
      next(new ApiError(HTTP_STATUS.TOO_MANY_REQUESTS, message, [], { retryAfter }));
    },
  });
}

// General ceiling for the whole API (per IP).
export const apiLimiter = limiter(300);

// Sending codes costs an email each time, so this one is strict.
export const otpRequestLimiter = limiter(
  otpRequest,
  "Too many code requests from this network. Please try again later.",
);

export const otpVerifyLimiter = limiter(
  otpVerify,
  "Too many verification attempts. Please try again later.",
);
