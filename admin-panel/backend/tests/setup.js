// Import this FIRST in every test file: it sets the environment before src/config/env.js loads.
// Each test file runs in its own process, so each gets its own temp storage folder.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miam-admin-test-"));

const defaults = {
  NODE_ENV: "test",
  SITE_ROOT: path.join(here, "fixtures"),
  SITE_URL: "http://localhost/miam",
  STORAGE_DIR: path.join(tmp, "storage"),
  LOGS_DIR: path.join(tmp, "logs"),
  JWT_SECRET: "test-secret-that-is-long-enough-for-validation",
  CORS_ORIGIN: "http://localhost:5500",
  SIGNUP_ALLOWED_EMAILS: "*",
  MAIL_TRANSPORT: "memory",
  OTP_RESEND_SECONDS: "0",
  OTP_REQUEST_LIMIT: "1000",
  OTP_VERIFY_LIMIT: "1000",
};

for (const [key, value] of Object.entries(defaults)) process.env[key] ??= value;

export const TEST_STORAGE_DIR = defaults.STORAGE_DIR;
