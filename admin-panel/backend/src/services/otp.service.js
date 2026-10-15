// Issues and checks one-time email codes.
// Only an HMAC of each code is kept in memory, codes are single-use, expire after
// OTP_TTL_MINUTES, allow OTP_MAX_ATTEMPTS wrong tries, and can't be re-sent during
// the OTP_RESEND_SECONDS cooldown.

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { otpProvider } from "../providers/otp.provider.js";
import { ApiError } from "../utils/ApiError.js";

const { length, ttlMs, maxAttempts, resendSeconds } = config.otp;

const keyFor = (purpose, email) => `${purpose}:${email}`;

const hashCode = (purpose, email, code) =>
  createHmac("sha256", config.jwt.secret).update(`${purpose}:${email}:${code}`).digest();

function generateCode() {
  return String(randomInt(0, 10 ** length)).padStart(length, "0");
}

export const otpService = {
  // Creates a new code (replacing any earlier one) and returns it in plain text so the
  // caller can email it. `meta` is handed back by verify() — e.g. the name typed at sign-up.
  issue(purpose, email, meta = {}) {
    const key = keyFor(purpose, email);
    const now = Date.now();
    const existing = otpProvider.get(key);

    if (existing) {
      const waitSeconds = Math.ceil((existing.sentAt + resendSeconds * 1000 - now) / 1000);
      if (waitSeconds > 0) {
        throw new ApiError(
          HTTP_STATUS.TOO_MANY_REQUESTS,
          `Please wait ${waitSeconds}s before requesting a new code`,
          [],
          { retryAfter: waitSeconds },
        );
      }
    }

    const code = generateCode();
    otpProvider.set(key, {
      hash: hashCode(purpose, email, code),
      expiresAt: now + ttlMs,
      sentAt: now,
      attempts: 0,
      meta,
    });
    return code;
  },

  // Returns the stored meta when the code matches; the code is then used up.
  verify(purpose, email, code) {
    const key = keyFor(purpose, email);
    const entry = otpProvider.get(key);
    if (!entry) throw new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.OTP_EXPIRED);

    const matches = timingSafeEqual(entry.hash, hashCode(purpose, email, code));
    if (!matches) {
      entry.attempts += 1;
      const left = maxAttempts - entry.attempts;
      if (left <= 0) {
        otpProvider.delete(key);
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.OTP_TOO_MANY_ATTEMPTS);
      }
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`,
        [],
        { attemptsLeft: left },
      );
    }

    otpProvider.delete(key);
    return entry.meta;
  },

  revoke(purpose, email) {
    otpProvider.delete(keyFor(purpose, email));
  },

  ttlSeconds: Math.round(ttlMs / 1000),
  resendSeconds,
};
