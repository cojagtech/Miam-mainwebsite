<?php
// miam_schema_migrations — which files from database/migrations-mysql have run.

declare(strict_types=1);

namespace Miam\Repositories;

use Miam\Providers\Database;

final class MigrationsRepository
{
    // Creates the tracking table if it doesn't exist yet (first run).
    public static function ensureTable(): void
    {
        Database::pdo()->exec(
            "CREATE TABLE IF NOT EXISTS miam_schema_migrations (
               version    VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
               checksum   CHAR(64)     CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
               applied_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
               PRIMARY KEY (version)
             ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
    }

    /** @return array<string, string>|null version => checksum, or null if the table doesn't exist yet */
    public static function applied(): ?array
    {
        $exists = Database::one(
            'SELECT 1 AS t FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?',
            ['miam_schema_migrations'],
        );
        if (!$exists) return null;
        $out = [];
        foreach (Database::all('SELECT version, checksum FROM miam_schema_migrations ORDER BY version') as $row) {
            $out[$row['version']] = $row['checksum'];
        }
        return $out;
    }

    public static function record(string $version, string $checksum): void
    {
        Database::run('INSERT INTO miam_schema_migrations (version, checksum) VALUES (?, ?)', [$version, $checksum]);
    }
}
