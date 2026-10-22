import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES } from "../constants/messages.js";
import { STAFF_ROLES } from "../constants/roles.js";
import { adminsRepository } from "../repositories/admins.repository.js";
import { tokenService } from "../services/token.service.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sessionCookie } from "../utils/sessionCookie.js";

// Resolves the session cookie to { admin, payload }. The admin must still exist in the
// admins table, so deleting someone's row ends their session on their next request.
async function sessionFromCookie(req) {
  const token = sessionCookie.read(req);
  if (!token) return { admin: null, reason: MESSAGES.AUTH_REQUIRED };

  const payload = tokenService.verify(token);
  if (!payload) return { admin: null, reason: MESSAGES.SESSION_EXPIRED };

  const admin = await adminsRepository.findById(payload.sub);
  return { admin, payload, reason: admin ? null : MESSAGES.AUTH_REQUIRED };
}

// Requires a valid session of an admin or the super admin; sets req.admin.
// An account whose access was revoked (role back to unauthorized) is logged out here.
// Every successful request renews the session, so it only expires when idle.
export const authenticate = asyncHandler(async (req, res, next) => {
  const { admin, payload, reason } = await sessionFromCookie(req);
  if (!admin) {
    sessionCookie.clear(res);
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, reason, [], { code: ERROR_CODES.SESSION_ENDED });
  }
  if (!STAFF_ROLES.includes(admin.role)) {
    sessionCookie.clear(res);
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, MESSAGES.ACCESS_PENDING, [], { code: ERROR_CODES.ACCESS_PENDING });
  }

  sessionCookie.set(res, tokenService.sign(admin, payload.authTime));
  req.admin = admin;
  next();
});

// Sets req.admin when there is a valid session, but never rejects (used by logout).
export const identify = asyncHandler(async (req, res, next) => {
  req.admin = (await sessionFromCookie(req)).admin;
  next();
});
