import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

const { secret, expiresIn } = config.jwt;
const CLAIMS = { issuer: "miam-admin", audience: "miam-admin" };

export const tokenService = {
  // Returns the signed token and when it expires (used for the cookie's expiry too).
  sign(admin) {
    const token = jwt.sign({ sub: admin.id, email: admin.email }, secret, {
      ...CLAIMS,
      expiresIn,
      algorithm: "HS256",
    });
    const { exp } = jwt.decode(token);
    return { token, expiresAt: new Date(exp * 1000) };
  },

  // Throws if the token is invalid or expired.
  verify(token) {
    return jwt.verify(token, secret, { ...CLAIMS, algorithms: ["HS256"] });
  },
};
