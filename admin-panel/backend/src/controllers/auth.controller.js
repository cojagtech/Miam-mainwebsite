import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { authService } from "../services/auth.service.js";
import { tokenService } from "../services/token.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sessionCookie } from "../utils/sessionCookie.js";
import { siteBaseUrl, siteHomeUrl } from "../utils/siteUrl.js";

const ctx = (req) => ({ ip: req.ip, requestId: req.id });

// Tells the frontend how long it can sit idle before the session ends.
const sessionInfo = () => ({ idleTimeoutSeconds: tokenService.idleSeconds });

export const authController = {
  requestSignupOtp: asyncHandler(async (req, res) => {
    const data = await authService.requestSignupOtp(req.valid.body);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, data, MESSAGES.OTP_SENT));
  }),

  // No session: the new account is unauthorized until the super admin approves it, so the
  // frontend sends the person on to the public website (`redirectTo`).
  verifySignup: asyncHandler(async (req, res) => {
    const { admin } = await authService.verifySignup(req.valid.body, ctx(req));
    res
      .status(HTTP_STATUS.CREATED)
      .json(new ApiResponse(HTTP_STATUS.CREATED, { admin, redirectTo: siteHomeUrl(req) }, MESSAGES.SIGNUP_PENDING));
  }),

  requestLoginOtp: asyncHandler(async (req, res) => {
    const data = await authService.requestLoginOtp(req.valid.body);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, data, MESSAGES.OTP_SENT));
  }),

  verifyLogin: asyncHandler(async (req, res) => {
    const { admin, token } = await authService.verifyLogin(req.valid.body, ctx(req));
    sessionCookie.set(res, token);
    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, { admin, ...sessionInfo() }, MESSAGES.LOGIN_SUCCESS));
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.admin, ctx(req));
    sessionCookie.clear(res);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, null, MESSAGES.LOGOUT_SUCCESS));
  }),

  // Also the frontend's keep-alive: `authenticate` renews the session on every call.
  // `siteUrl` is where the public website lives, for preview links and image thumbnails.
  me: (req, res) => {
    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, { admin: req.admin, siteUrl: siteBaseUrl(req), ...sessionInfo() }));
  },
};
