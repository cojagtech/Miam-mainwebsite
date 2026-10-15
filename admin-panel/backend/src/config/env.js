// Reads process.env once, validates it and exports a frozen config object.
// Nothing else in the app reads process.env directly.

import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import Joi from "joi";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

dotenv.config({ path: path.join(BACKEND_ROOT, ".env"), quiet: true });

const schema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "production", "test").default("development"),
  PORT: Joi.number().port().default(5000),

  SITE_ROOT: Joi.string().required(),
  SITE_URL: Joi.string().uri().required(),
  STORAGE_DIR: Joi.string().default("storage"),
  LOGS_DIR: Joi.string().default("logs"),

  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default("8h"),
  CORS_ORIGIN: Joi.string().allow("").default(""),

  // "" = sign-up disabled, "*" = anyone, otherwise comma list of emails and/or "@domain.com"
  SIGNUP_ALLOWED_EMAILS: Joi.string().allow("").default(""),

  OTP_TTL_MINUTES: Joi.number().integer().min(1).max(30).default(10),
  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).max(10).default(5),
  OTP_RESEND_SECONDS: Joi.number().integer().min(0).default(60),
  OTP_REQUEST_LIMIT: Joi.number().integer().min(1).default(5),
  OTP_VERIFY_LIMIT: Joi.number().integer().min(1).default(10),

  MAIL_TRANSPORT: Joi.string().valid("smtp", "console", "memory").default("console"),
  SMTP_HOST: Joi.string().when("MAIL_TRANSPORT", { is: "smtp", then: Joi.required() }),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_SECURE: Joi.boolean().default(false),
  SMTP_USER: Joi.string().allow(""),
  SMTP_PASS: Joi.string().allow(""),
  MAIL_FROM: Joi.string().when("MAIL_TRANSPORT", { is: "smtp", then: Joi.required() }),

  UPLOAD_MAX_MB: Joi.number().min(1).default(5),
  BACKUP_KEEP: Joi.number().integer().min(1).default(20),
  LOG_LEVEL: Joi.string()
    .valid("fatal", "error", "warn", "info", "debug", "trace", "silent")
    .default("info"),
}).unknown(true);

const { value: env, error } = schema.validate(process.env, { abortEarly: false });

if (error) {
  throw new Error(`Invalid environment:\n  - ${error.details.map((d) => d.message).join("\n  - ")}`);
}

const isProd = env.NODE_ENV === "production";
const list = (value) => value.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const signupAllowList = list(env.SIGNUP_ALLOWED_EMAILS);

if (isProd && env.MAIL_TRANSPORT !== "smtp") {
  throw new Error("Invalid environment: MAIL_TRANSPORT must be \"smtp\" in production");
}
if (isProd && /change-me/i.test(env.JWT_SECRET)) {
  throw new Error("Invalid environment: JWT_SECRET still has the example value");
}
if (isProd && signupAllowList.includes("*")) {
  throw new Error("Invalid environment: SIGNUP_ALLOWED_EMAILS cannot be \"*\" in production");
}

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProd,
  isTest: env.NODE_ENV === "test",
  port: env.PORT,
  logLevel: env.LOG_LEVEL,

  paths: Object.freeze({
    backendRoot: BACKEND_ROOT,
    siteRoot: path.resolve(env.SITE_ROOT),
    storageDir: path.resolve(BACKEND_ROOT, env.STORAGE_DIR),
    logsDir: path.resolve(BACKEND_ROOT, env.LOGS_DIR),
    adminFrontend: path.resolve(BACKEND_ROOT, "../frontend"),
  }),
  siteUrl: env.SITE_URL,

  jwt: Object.freeze({ secret: env.JWT_SECRET, expiresIn: env.JWT_EXPIRES_IN }),
  cookie: Object.freeze({ name: "miam_admin", path: "/api", secure: isProd }),
  cors: Object.freeze({ origins: env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean) }),

  signup: Object.freeze({ allowList: signupAllowList }),
  otp: Object.freeze({
    length: 6,
    ttlMs: env.OTP_TTL_MINUTES * 60 * 1000,
    maxAttempts: env.OTP_MAX_ATTEMPTS,
    resendSeconds: env.OTP_RESEND_SECONDS,
  }),
  rateLimit: Object.freeze({
    windowMs: 15 * 60 * 1000,
    otpRequest: env.OTP_REQUEST_LIMIT,
    otpVerify: env.OTP_VERIFY_LIMIT,
  }),

  mail: Object.freeze({
    transport: env.MAIL_TRANSPORT,
    from: env.MAIL_FROM,
    smtp: Object.freeze({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    }),
  }),

  upload: Object.freeze({ maxBytes: env.UPLOAD_MAX_MB * 1024 * 1024 }),
  backupKeep: env.BACKUP_KEEP,
});
