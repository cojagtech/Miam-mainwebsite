<?php
// Applies the SQL files in database/migrations-mysql in name order and records them in
// miam_schema_migrations. A checksum catches files edited after being applied.
//
// MySQL commits every CREATE / ALTER at once (no transactional DDL), so a file can't be applied
// all-or-nothing. Instead each statement runs on its own, the file is recorded only after all of
// them succeeded, and a failure names the statement. Migration files are written to be re-runnable.
//
// Requests check the schema too (assertUpToDate): the app refuses to work against a database with
// pending or edited migrations, like the Node version refused to start. The result is cached in
// storage/ keyed by the files' checksums, so normal requests don't query for it.

declare(strict_types=1);

namespace Miam\Services;

use Miam\Config;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Providers\Database;
use Miam\Repositories\MigrationsRepository;
use Miam\Support\Logger;

final class MigrationService
{
    private const FILE_PATTERN = '/^\d{4}_[\w-]+\.sql$/';

    /** @return list<array{version: string, sql: string, checksum: string}> */
    private static function files(): array
    {
        $dir = Config::get()->paths['migrations'];
        if (!is_dir($dir)) return [];
        $names = array_values(array_filter(scandir($dir) ?: [], static fn ($n) => preg_match(self::FILE_PATTERN, $n)));
        sort($names, SORT_STRING);
        return array_map(static function (string $name) use ($dir): array {
            $sql = (string) file_get_contents("$dir/$name");
            return [
                'version' => substr($name, 0, -4),
                'sql' => $sql,
                'checksum' => hash('sha256', str_replace("\r\n", "\n", $sql)),
            ];
        }, $names);
    }

    /** @return list<array{version: string, state: string}> state: applied | pending | changed */
    public static function status(): array
    {
        $applied = MigrationsRepository::applied() ?? [];
        return array_map(static fn (array $f): array => [
            'version' => $f['version'],
            'state' => !isset($applied[$f['version']]) ? 'pending' : ($applied[$f['version']] === $f['checksum'] ? 'applied' : 'changed'),
        ], self::files());
    }

    /**
     * Runs every pending file; returns the versions applied.
     * @param (callable(string): void)|null $onApply
     * @return list<string>
     */
    public static function migrate(?callable $onApply = null): array
    {
        MigrationsRepository::ensureTable();
        $applied = MigrationsRepository::applied() ?? [];
        $files = self::files();

        $changed = array_filter($files, static fn ($f) => isset($applied[$f['version']]) && $applied[$f['version']] !== $f['checksum']);
        if ($changed) {
            throw new \RuntimeException(
                'These migrations were edited after being applied: ' . implode(', ', array_column($changed, 'version'))
                . '. Put changes in a new migration file instead.'
            );
        }

        $done = [];
        foreach ($files as $file) {
            if (isset($applied[$file['version']])) continue;
            foreach (self::statements($file['sql']) as $i => $statement) {
                try {
                    Database::pdo()->exec($statement);
                } catch (\PDOException $e) {
                    $preview = preg_replace('/\s+/', ' ', substr($statement, 0, 120));
                    throw new \RuntimeException(
                        "{$file['version']}, statement " . ($i + 1) . " failed: {$e->getMessage()}\n  → {$preview}…\n"
                        . 'Statements before it are already applied (MySQL commits DDL at once). Fix the cause and run again.',
                        0,
                        $e,
                    );
                }
            }
            MigrationsRepository::record($file['version'], $file['checksum']);
            if ($onApply) $onApply($file['version']);
            $done[] = $file['version'];
        }
        self::clearCache();
        return $done;
    }

    // For requests: 503 when the database schema isn't what this code expects.
    public static function assertUpToDate(): void
    {
        $files = self::files();
        $fingerprint = hash('sha256', implode("\n", array_map(static fn ($f) => "{$f['version']}:{$f['checksum']}", $files)));
        $cache = self::cacheFile();
        if (is_file($cache) && trim((string) @file_get_contents($cache)) === $fingerprint) return;

        $status = self::status();
        $pending = array_column(array_filter($status, static fn ($m) => $m['state'] === 'pending'), 'version');
        $changed = array_column(array_filter($status, static fn ($m) => $m['state'] === 'changed'), 'version');
        if ($changed || $pending) {
            Logger::fatal($changed
                ? 'Migrations edited after being applied: ' . implode(', ', $changed)
                : 'Database has pending migrations (' . implode(', ', $pending) . '). Run: php bin/migrate.php');
            throw new ApiError(HttpStatus::SERVICE_UNAVAILABLE, Messages::DB_UNAVAILABLE);
        }
        @file_put_contents($cache, $fingerprint);
    }

    // Health check: 'ok', 'pending' or 'changed' (never throws for schema state).
    public static function schemaState(): string
    {
        $states = array_column(self::status(), 'state');
        if (in_array('changed', $states, true)) return 'changed';
        if (in_array('pending', $states, true)) return 'pending';
        return 'ok';
    }

    private static function cacheFile(): string
    {
        return Config::get()->paths['storage'] . '/locks/schema-ok';
    }

    private static function clearCache(): void
    {
        @unlink(self::cacheFile()); // re-checked (and re-written) on the next request
    }

    /**
     * Splits a SQL file into statements on ";" outside quotes and comments.
     * Enough for migration files (no stored procedures / DELIMITER).
     *
     * @return list<string>
     */
    public static function statements(string $sql): array
    {
        $out = [];
        $current = '';
        $len = strlen($sql);
        for ($i = 0; $i < $len; $i++) {
            $c = $sql[$i];
            $next = $sql[$i + 1] ?? '';

            if ($c === '-' && $next === '-' && (($sql[$i + 2] ?? ' ') === ' ' || ($sql[$i + 2] ?? '') === "\t" || ($sql[$i + 2] ?? "\n") === "\n")) {
                $end = strpos($sql, "\n", $i);
                $i = $end === false ? $len : $end;
                $current .= "\n";
                continue;
            }
            if ($c === '#') {
                $end = strpos($sql, "\n", $i);
                $i = $end === false ? $len : $end;
                $current .= "\n";
                continue;
            }
            if ($c === '/' && $next === '*') {
                $end = strpos($sql, '*/', $i + 2);
                $i = $end === false ? $len : $end + 1;
                $current .= ' ';
                continue;
            }
            if ($c === "'" || $c === '"' || $c === '`') {
                $j = $i + 1;
                while ($j < $len) {
                    if ($sql[$j] === '\\' && $c !== '`') { $j += 2; continue; }
                    if ($sql[$j] === $c) {
                        if (($sql[$j + 1] ?? '') === $c) { $j += 2; continue; } // doubled quote
                        break;
                    }
                    $j++;
                }
                $current .= substr($sql, $i, $j - $i + 1);
                $i = $j;
                continue;
            }
            if ($c === ';') {
                if (trim($current) !== '') $out[] = trim($current);
                $current = '';
                continue;
            }
            $current .= $c;
        }
        if (trim($current) !== '') $out[] = trim($current);
        return $out;
    }
}
