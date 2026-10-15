// Email-OTP sign-up and login.
//
// Sign-up: requestSignupOtp({ name, email }) -> email code -> verifySignup({ email, otp })
//          -> account created and logged in. An existing email gets "User already exists".
// Login:   requestLoginOtp({ email }) -> email code -> verifyLogin({ email, otp }) -> logged in.
//
// `ctx` is { ip, requestId } from the controller, used only for the audit log.

import { config } from "../config/env.js";
import { AUDIT_ACTION, OTP_PURPOSE } from "../constants/auth.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { mailProvider } from "../providers/mail.provider.js";
import { adminsRepository } from "../repositories/admins.repository.js";
import { auditLogRepository } from "../repositories/auditLog.repository.js";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";
import { otpService } from "./otp.service.js";
import { tokenService } from "./token.service.js";

function isSignupAllowed(email) {
  const { allowList } = config.signup;
  if (allowList.includes("*")) return true;
  const domain = email.slice(email.lastIndexOf("@"));
  return allowList.includes(email) || allowList.includes(domain);
}

function otpEmail(purpose, code) {
  const minutes = Math.round(otpService.ttlSeconds / 60);
  const action = purpose === OTP_PURPOSE.SIGNUP ? "create your account" : "log in";
  const subject =
    purpose === OTP_PURPOSE.SIGNUP ? "Your Mïam Admin sign-up code" : "Your Mïam Admin login code";

  const text = [
    `Your code to ${action} on the Mïam Admin Panel is: ${code}`,
    "",
    `It expires in ${minutes} minutes and can be used once.`,
    "If you didn't request this, you can ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:440px;margin:auto;color:#1f2937">
      <h2 style="color:#0b1f4d;margin-bottom:4px">Mïam Admin Panel</h2>
      <p>Use this code to ${action}:</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1e3a8a;margin:16px 0">${code}</p>
      <p style="color:#6b7280;font-size:14px">It expires in ${minutes} minutes and can be used once.<br>
      If you didn't request this, you can ignore this email.</p>
    </div>`;

  return { subject, text, html };
}

async function sendCode(purpose, email, code) {
  try {
    await mailProvider.send({ to: email, ...otpEmail(purpose, code) });
  } catch (err) {
    // Don't leave an unsent code blocking the resend cooldown.
    await otpService.revoke(purpose, email).catch(() => {});
    logger.error({ err, purpose }, "Failed to send OTP email");
    throw new ApiError(HTTP_STATUS.BAD_GATEWAY, MESSAGES.MAIL_FAILED);
  }
}

async function audit(action, admin, ctx) {
  try {
    await auditLogRepository.create({ action, admin, ...ctx });
  } catch (err) {
    logger.error({ err, action }, "Failed to write audit log");
  }
}

function pendingResponse(email) {
  return { email, expiresInSeconds: otpService.ttlSeconds, resendInSeconds: otpService.resendSeconds };
}

export const authService = {
  async requestSignupOtp({ name, email }) {
    if (await adminsRepository.findByEmail(email)) {
      throw new ApiError(HTTP_STATUS.CONFLICT, MESSAGES.USER_EXISTS);
    }
    if (!isSignupAllowed(email)) {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, MESSAGES.SIGNUP_NOT_ALLOWED);
    }
    const code = await otpService.issue(OTP_PURPOSE.SIGNUP, email, { name });
    await sendCode(OTP_PURPOSE.SIGNUP, email, code);
    return pendingResponse(email);
  },

  async verifySignup({ email, otp }, ctx) {
    const { name } = await otpService.verify(OTP_PURPOSE.SIGNUP, email, otp);
    const admin = await adminsRepository.create({ name, email });
    if (!admin) throw new ApiError(HTTP_STATUS.CONFLICT, MESSAGES.USER_EXISTS);
    await audit(AUDIT_ACTION.SIGNUP, admin, ctx);
    return { admin, ...tokenService.sign(admin) };
  },

  async requestLoginOtp({ email }) {
    if (!(await adminsRepository.findByEmail(email))) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, MESSAGES.USER_NOT_FOUND);
    }
    const code = await otpService.issue(OTP_PURPOSE.LOGIN, email);
    await sendCode(OTP_PURPOSE.LOGIN, email, code);
    return pendingResponse(email);
  },

  async verifyLogin({ email, otp }, ctx) {
    await otpService.verify(OTP_PURPOSE.LOGIN, email, otp);
    const admin = await adminsRepository.recordLogin(email);
    if (!admin) throw new ApiError(HTTP_STATUS.NOT_FOUND, MESSAGES.USER_NOT_FOUND);
    await audit(AUDIT_ACTION.LOGIN, admin, ctx);
    return { admin, ...tokenService.sign(admin) };
  },

  async logout(admin, ctx) {
    if (admin) await audit(AUDIT_ACTION.LOGOUT, admin, ctx);
  },
};
