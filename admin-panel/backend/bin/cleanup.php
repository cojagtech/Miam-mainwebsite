<?php
// php bin/cleanup.php — housekeeping, meant for an hourly cron job:
//   0 * * * *  php /home3/surja8og/miam-admin/backend/bin/cleanup.php
// (removes expired login codes and rate-limit counters, old audit entries, extra history versions)

declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);

require __DIR__ . '/../src/bootstrap.php';

use Miam\Services\CleanupService;

try {
    foreach (CleanupService::run() as $task => $removed) echo str_pad((string) $removed, 6, ' ', STR_PAD_LEFT) . "  $task\n";
} catch (Throwable $e) {
    fwrite(STDERR, "Cleanup failed: {$e->getMessage()}\n");
    exit(1);
}
