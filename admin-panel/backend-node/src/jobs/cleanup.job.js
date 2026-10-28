// Hourly housekeeping (also runs once at startup):
// - expired OTP codes (used ones are deleted straight away)
// - audit log entries older than AUDIT_RETENTION_DAYS (default 15)
// - content history beyond BACKUP_KEEP versions per file (default 10); saves already trim
//   their own file, this catches anything left over

import { config } from "../config/env.js";
import { auditLogRepository } from "../repositories/auditLog.repository.js";
import { contentBackupsRepository } from "../repositories/contentBackups.repository.js";
import { otpService } from "../services/otp.service.js";
import { logger } from "../utils/logger.js";

const EVERY_MS = 60 * 60 * 1000;

const TASKS = [
  ["expired OTP codes", () => otpService.deleteExpired()],
  [`audit log entries older than ${config.auditRetentionDays} days`, () => auditLogRepository.deleteOlderThan(config.auditRetentionDays)],
  [`content history beyond ${config.backupKeep} versions per file`, () => contentBackupsRepository.pruneAll(config.backupKeep)],
];

export async function runCleanup() {
  for (const [name, task] of TASKS) {
    try {
      const removed = await task();
      if (removed) logger.info({ removed }, `Cleanup: removed ${name}`);
    } catch (err) {
      logger.warn({ err }, `Cleanup failed: ${name}`);
    }
  }
}

export function startCleanupJob() {
  runCleanup();
  const timer = setInterval(runCleanup, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
