import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { authService } from "../services/auth.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const { name: COOKIE_NAME, path: COOKIE_PATH, secure } = config.cookie;
const COOKIE_OPTIONS = { httpOnly: true, secure, sameSite: "strict", path: COOKIE_PATH };

const ctx = (req) => ({ ip: req.ip, requestId: req.id });

function setSession(res, { token, expiresAt }) {
  res.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, expires: expiresAt });
}

export const authController = {
  requestSignupOtp: asyncHandler(async (req, res) => {
    const data = await authService.requestSignupOtp(req.valid.body);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, data, MESSAGES.OTP_SENT));
  }),

  verifySignup: asyncHandler(async (req, res) => {
    const { admin, ...session } = await authService.verifySignup(req.valid.body, ctx(req));
    setSession(res, session);
    res
      .status(HTTP_STATUS.CREATED)
      .json(new ApiResponse(HTTP_STATUS.CREATED, { admin, expiresAt: session.expiresAt }, MESSAGES.SIGNUP_SUCCESS));
  }),

  requestLoginOtp: asyncHandler(async (req, res) => {
    const data = await authService.requestLoginOtp(req.valid.body);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, data, MESSAGES.OTP_SENT));
  }),

  verifyLogin: asyncHandler(async (req, res) => {
    const { admin, ...session } = await authService.verifyLogin(req.valid.body, ctx(req));
    setSession(res, session);
    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, { admin, expiresAt: session.expiresAt }, MESSAGES.LOGIN_SUCCESS));
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.admin, ctx(req));
    res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, null, MESSAGES.LOGOUT_SUCCESS));
  }),

  me: (req, res) => {
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, { admin: req.admin }));
  },
};
