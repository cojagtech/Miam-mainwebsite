// Reads process.env once, validates it and exports a frozen config object.
// Nothing else in the app reads process.env directly.

import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import Joi from "joi";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

dotenv.config({ path: path.join(BACKEND_ROOT, ".env"), quiet: true });

const DATABASE_URL_HELP =
  "DATABASE_URL must be a postgresql://… connection string with the placeholders filled in " +
  "(URL-encode special characters in the password)";

const schema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "production").default("development"),
  PORT: Joi.number().port().default(5000),

  // Relative paths resolve from admin-panel/backend; the default is this repo's site folder.
  SITE_ROOT: Joi.string().default("../../frontend"),
  // Only when the public site is hosted elsewhere; otherwise this server serves it at /frontend.
  SITE_URL: Joi.string().uri().allow("").default(""),

  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgres", "postgresql"] })
    .required()
    .messages({
      "string.uri": DATABASE_URL_HELP,
      "string.uriCustomScheme": DATABASE_URL_HELP,
    }),

  JWT_SECRET: Joi.string().min(32).required(),
  // Logged out after this long without activity, and in any case this long after the code was entered.
  SESSION_IDLE_MINUTES: Joi.number().integer().min(5).max(240).default(30),
  SESSION_MAX_HOURS: Joi.number().integer().min(1).max(24).default(12),
  CORS_ORIGIN: Joi.string().allow("").default(""),

  // "" = sign-up disabled, "*" = anyone, otherwise comma list of emails and/or "@domain.com"
  SIGNUP_ALLOWED_EMAILS: Joi.string().allow("").default(""),

  OTP_TTL_MINUTES: Joi.number().integer().min(1).max(30).default(10),
  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).max(10).default(5),
  OTP_RESEND_SECONDS: Joi.number().integer().min(0).default(60),
  OTP_REQUEST_LIMIT: Joi.number().integer().min(1).default(5),
  OTP_VERIFY_LIMIT: Joi.number().integer().min(1).default(10),

  // Versions kept per site file in the content history.
  BACKUP_KEEP: Joi.number().integer().min(1).max(500).default(10),
  // Audit log entries older than this are deleted by the hourly cleanup job.
  AUDIT_RETENTION_DAYS: Joi.number().integer().min(1).max(3650).default(15),

  MAIL_TRANSPORT: Joi.string().valid("smtp", "console").default("console"),
  SMTP_HOST: Joi.string().when("MAIL_TRANSPORT", { is: "smtp", then: Joi.required() }),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_SECURE: Joi.boolean().default(false),
  SMTP_USER: Joi.string().allow(""),
  SMTP_PASS: Joi.string().allow(""),
  MAIL_FROM: Joi.string().when("MAIL_TRANSPORT", { is: "smtp", then: Joi.required() }),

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
  port: env.PORT,
  logLevel: env.LOG_LEVEL,

  paths: Object.freeze({
    siteRoot: path.resolve(BACKEND_ROOT, env.SITE_ROOT),
    adminFrontend: path.resolve(BACKEND_ROOT, "../frontend"),
    migrations: path.resolve(BACKEND_ROOT, "../database/migrations"),
  }),
  siteUrl: env.SITE_URL || null,

  db: Object.freeze({ url: env.DATABASE_URL }),

  jwt: Object.freeze({ secret: env.JWT_SECRET }),
  backupKeep: env.BACKUP_KEEP,
  auditRetentionDays: env.AUDIT_RETENTION_DAYS,
  session: Object.freeze({
    idleSeconds: env.SESSION_IDLE_MINUTES * 60,
    maxSeconds: env.SESSION_MAX_HOURS * 60 * 60,
  }),
  cookie: Object.freeze({ name: "miam_admin", path: "/api", secure: isProd }),
  cors: Object.freeze({ origins: env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean) }),

  signup: Object.freeze({ allowList: signupAllowList }),
  otp: Object.freeze({
    length: 6,
    ttlSeconds: env.OTP_TTL_MINUTES * 60,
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
});
