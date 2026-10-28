import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authenticate, identify } from "../middlewares/auth.middleware.js";
import { otpRequestLimiter, otpVerifyLimiter } from "../middlewares/rateLimit.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  loginRequestSchema,
  signupRequestSchema,
  verifyOtpSchema,
} from "../validators/auth.validator.js";

const router = Router();

router.post("/signup/request-otp", otpRequestLimiter, validate(signupRequestSchema), authController.requestSignupOtp);
router.post("/signup/verify", otpVerifyLimiter, validate(verifyOtpSchema), authController.verifySignup);

router.post("/login/request-otp", otpRequestLimiter, validate(loginRequestSchema), authController.requestLoginOtp);
router.post("/login/verify", otpVerifyLimiter, validate(verifyOtpSchema), authController.verifyLogin);

router.post("/logout", identify, authController.logout);
router.get("/me", authenticate, authController.me);

export default router;
