import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { adminsProvider } from "../providers/admins.provider.js";
import { tokenService } from "../services/token.service.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Resolves the session cookie to an admin, or null. The admin must still exist in
// admins.json, so removing someone from that file ends their session immediately.
async function adminFromCookie(req) {
  const token = req.cookies?.[config.cookie.name];
  if (!token) return { admin: null, reason: MESSAGES.AUTH_REQUIRED };

  let payload;
  try {
    payload = tokenService.verify(token);
  } catch {
    return { admin: null, reason: MESSAGES.SESSION_EXPIRED };
  }

  const admin = await adminsProvider.findById(payload.sub);
  return { admin, reason: admin ? null : MESSAGES.AUTH_REQUIRED };
}

// Requires a valid session; sets req.admin.
export const authenticate = asyncHandler(async (req, res, next) => {
  const { admin, reason } = await adminFromCookie(req);
  if (!admin) throw new ApiError(HTTP_STATUS.UNAUTHORIZED, reason);
  req.admin = admin;
  next();
});

// Sets req.admin when there is a valid session, but never rejects (used by logout).
export const identify = asyncHandler(async (req, res, next) => {
  req.admin = (await adminFromCookie(req)).admin;
  next();
});
