// Issues and checks one-time email codes.
// Only an HMAC of each code is stored, codes are single-use, expire after OTP_TTL_MINUTES,
// allow OTP_MAX_ATTEMPTS wrong tries, and can't be re-sent during OTP_RESEND_SECONDS.

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { otpCodesRepository } from "../repositories/otpCodes.repository.js";
import { ApiError } from "../utils/ApiError.js";

const { length, ttlSeconds, maxAttempts, resendSeconds } = config.otp;

const hashCode = (purpose, email, code) =>
  createHmac("sha256", config.jwt.secret).update(`${purpose}:${email}:${code}`).digest();

function generateCode() {
  return String(randomInt(0, 10 ** length)).padStart(length, "0");
}

export const otpService = {
  // Creates a new code (replacing any earlier one) and returns it in plain text so the
  // caller can email it. `meta` is handed back by verify() — e.g. the name typed at sign-up.
  async issue(purpose, email, meta = {}) {
    const code = generateCode();
    const result = await otpCodesRepository.upsert({
      purpose,
      email,
      codeHash: hashCode(purpose, email, code),
      meta,
      ttlSeconds,
      cooldownSeconds: resendSeconds,
    });

    if (!result.saved) {
      throw new ApiError(
        HTTP_STATUS.TOO_MANY_REQUESTS,
        `Please wait ${result.waitSeconds}s before requesting a new code`,
        [],
        { retryAfter: result.waitSeconds },
      );
    }
    return code;
  },

  // Returns the stored meta when the code matches; the code is then used up.
  async verify(purpose, email, code) {
    const entry = await otpCodesRepository.findValid(purpose, email);
    if (!entry) throw new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.OTP_EXPIRED);

    const submitted = hashCode(purpose, email, code);
    if (!timingSafeEqual(entry.code_hash, submitted)) {
      const left = await otpCodesRepository.recordFailedAttempt(purpose, email, maxAttempts);
      if (left === 0) throw new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.OTP_TOO_MANY_ATTEMPTS);
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`,
        [],
        { attemptsLeft: left },
      );
    }

    // Another request may have used the code a moment ago — then it no longer counts.
    const meta = await otpCodesRepository.consume(purpose, email, submitted);
    if (!meta) throw new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.OTP_EXPIRED);
    return meta;
  },

  revoke(purpose, email) {
    return otpCodesRepository.delete(purpose, email);
  },

  deleteExpired() {
    return otpCodesRepository.deleteExpired();
  },

  ttlSeconds,
  resendSeconds,
};
