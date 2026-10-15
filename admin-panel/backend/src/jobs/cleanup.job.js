// Periodic housekeeping: removes expired OTP codes (used ones are deleted straight away).

import { otpService } from "../services/otp.service.js";
import { logger } from "../utils/logger.js";

const EVERY_MS = 60 * 60 * 1000;

async function run() {
  try {
    const removed = await otpService.deleteExpired();
    if (removed) logger.debug({ removed }, "Removed expired OTP codes");
  } catch (err) {
    logger.warn({ err }, "OTP cleanup failed");
  }
}

export function startCleanupJob() {
  run();
  const timer = setInterval(run, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
