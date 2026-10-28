<?php
// php bin/migrate.php            apply pending files from database/migrations-mysql
// php bin/migrate.php --status   list each migration as applied / pending / changed,
//                                plus the PHP and MySQL versions

declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);

require __DIR__ . '/../src/bootstrap.php';

use Miam\Providers\Database;
use Miam\Services\MigrationService;

$statusOnly = in_array('--status', $argv, true);

try {
    if ($statusOnly) {
        echo 'PHP   ' . PHP_VERSION . "\n";
        echo 'MySQL ' . Database::serverVersion() . "\n\n";
        $status = MigrationService::status();
        if (!$status) echo "No migration files found.\n";
        foreach ($status as $m) echo str_pad($m['state'], 9) . $m['version'] . "\n";
    } else {
        $applied = MigrationService::migrate(static function (string $v): void { echo "applied  $v\n"; });
        echo $applied ? 'Done: ' . count($applied) . " migration(s) applied.\n" : "Database is already up to date.\n";
    }
} catch (Throwable $e) {
    fwrite(STDERR, 'Migration failed: ' . $e->getMessage() . "\n");
    exit(1);
}
