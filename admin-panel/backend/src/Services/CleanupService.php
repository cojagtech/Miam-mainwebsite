<?php
// Housekeeping (the Node version ran it hourly with setInterval):
// - expired login codes (used ones are deleted straight away)
// - audit log entries older than AUDIT_RETENTION_DAYS (default 15)
// - content history beyond BACKUP_KEEP versions per file (default 10); saves already trim
//   their own file, this catches anything left over
// - expired rate-limit counters
// - log files in storage/logs older than 30 days
//
// Runs from cron (bin/cleanup.php, hourly) and, as a fallback when no cron job is set up, at
// most once an hour after a successful login (runIfDue).

declare(strict_types=1);

namespace Miam\Services;

use Miam\Config;
use Miam\Repositories\AuditLogRepository;
use Miam\Repositories\ContentBackupsRepository;
use Miam\Repositories\OtpCodesRepository;
use Miam\Repositories\RateLimitsRepository;
use Miam\Support\Logger;

final class CleanupService
{
    private const INTERVAL_SECONDS = 3600;
    private const LOG_DAYS = 30;

    /** @return array<string, int> task name => rows removed */
    public static function run(): array
    {
        $config = Config::get();
        $tasks = [
            'expired login codes' => static fn () => OtpCodesRepository::deleteExpired(),
            "audit log entries older than {$config->auditRetentionDays} days" => static fn () => AuditLogRepository::deleteOlderThan($config->auditRetentionDays),
            "content history beyond {$config->backupKeep} versions per file" => static fn () => ContentBackupsRepository::pruneAll($config->backupKeep),
            'expired rate-limit counters' => static fn () => RateLimitsRepository::deleteExpired(),
            'log files older than ' . self::LOG_DAYS . ' days' => static fn () => self::deleteOldLogs($config->paths['storage'] . '/logs'),
        ];

        $results = [];
        foreach ($tasks as $name => $task) {
            try {
                $removed = $task();
                $results[$name] = $removed;
                if ($removed) Logger::info("Cleanup: removed $name", ['removed' => $removed]);
            } catch (\Throwable $e) {
                Logger::warn("Cleanup failed: $name", ['err' => $e]);
            }
        }
        @touch(self::markerFile());
        return $results;
    }

    // Runs the cleanup if it hasn't run in the last hour. Never throws.
    public static function runIfDue(): void
    {
        try {
            $marker = self::markerFile();
            if (is_file($marker) && time() - (int) filemtime($marker) < self::INTERVAL_SECONDS) return;
            self::run();
        } catch (\Throwable $e) {
            Logger::warn('Cleanup skipped', ['err' => $e]);
        }
    }

    private static function deleteOldLogs(string $dir): int
    {
        $removed = 0;
        foreach (glob($dir . '/app-*.log') ?: [] as $file) {
            if (time() - (int) filemtime($file) > self::LOG_DAYS * 86400 && @unlink($file)) $removed++;
        }
        return $removed;
    }

    private static function markerFile(): string
    {
        return Config::get()->paths['storage'] . '/locks/cleanup-last-run';
    }
}
