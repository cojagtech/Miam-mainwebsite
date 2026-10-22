// Session tokens. Each token is short-lived (SESSION_IDLE_MINUTES) and is re-issued on every
// authenticated request, so a session ends after that long without activity. `authTime`
// (when the email code was entered) is carried over on renewal and caps the whole session
// at SESSION_MAX_HOURS, after which a new code is required.

import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

const { secret } = config.jwt;
const { idleSeconds, maxSeconds } = config.session;
const CLAIMS = { issuer: "miam-admin", audience: "miam-admin" };

const nowSeconds = () => Math.floor(Date.now() / 1000);

export const tokenService = {
  // `authTime` defaults to now, i.e. a fresh login.
  sign(admin, authTime = nowSeconds()) {
    return jwt.sign({ sub: admin.id, email: admin.email, authTime }, secret, {
      ...CLAIMS,
      expiresIn: idleSeconds,
      algorithm: "HS256",
    });
  },

  // Returns the payload, or null if the token is invalid, idle-expired or past the max age.
  verify(token) {
    try {
      const payload = jwt.verify(token, secret, { ...CLAIMS, algorithms: ["HS256"] });
      if (!payload.authTime || nowSeconds() - payload.authTime > maxSeconds) return null;
      return payload;
    } catch {
      return null;
    }
  },

  idleSeconds,
};
