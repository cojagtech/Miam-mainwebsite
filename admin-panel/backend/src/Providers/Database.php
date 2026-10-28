<?php
// MySQL connection (PDO). Repositories use run/one/all; anything that must be all-or-nothing
// uses transaction(). Connects lazily on first use, once per request.
// Session settings: utf8mb4, UTC, strict SQL mode — so values are never silently truncated.

declare(strict_types=1);

namespace Miam\Providers;

use Miam\Config;
use PDO;
use PDOException;
use PDOStatement;

final class Database
{
    private static ?PDO $pdo = null;
    private static int $depth = 0;

    // MySQL client / server error codes meaning "the database is down or overloaded".
    private const UNAVAILABLE_CODES = [1040, 1053, 1203, 2002, 2003, 2005, 2006, 2013];

    public static function pdo(): PDO
    {
        if (self::$pdo) return self::$pdo;
        $db = Config::get()->db;
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $db['host'], $db['port'], $db['name']);
        self::$pdo = new PDO($dsn, $db['user'], $db['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_STRINGIFY_FETCHES => false,
            PDO::ATTR_TIMEOUT => 5,
            PDO::MYSQL_ATTR_INIT_COMMAND => "SET time_zone = '+00:00', sql_mode = 'STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'",
        ]);
        return self::$pdo;
    }

    public static function run(string $sql, array $params = []): PDOStatement
    {
        $stmt = self::pdo()->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    }

    public static function one(string $sql, array $params = []): ?array
    {
        $row = self::run($sql, $params)->fetch();
        return $row === false ? null : $row;
    }

    /** @return list<array<string, mixed>> */
    public static function all(string $sql, array $params = []): array
    {
        return self::run($sql, $params)->fetchAll();
    }

    // Rows changed by an INSERT / UPDATE / DELETE.
    public static function affected(string $sql, array $params = []): int
    {
        return self::run($sql, $params)->rowCount();
    }

    /**
     * Runs $work inside a transaction and returns its result; rolls back on any exception.
     * A nested call joins the outer transaction.
     *
     * @template T
     * @param callable(): T $work
     * @return T
     */
    public static function transaction(callable $work): mixed
    {
        $pdo = self::pdo();
        if (self::$depth > 0) return $work();

        $pdo->beginTransaction();
        self::$depth++;
        try {
            $result = $work();
            $pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        } finally {
            self::$depth--;
        }
    }

    public static function serverVersion(): string
    {
        return (string) self::pdo()->query('select version()')->fetchColumn();
    }

    public static function isUnavailable(\Throwable $e): bool
    {
        if (!$e instanceof PDOException) return false;
        $code = $e->errorInfo[1] ?? (is_int($e->getCode()) ? $e->getCode() : null);
        if (in_array($code, self::UNAVAILABLE_CODES, true)) return true;
        return (bool) preg_match('/gone away|Lost connection|Connection refused|timed out|No such file or directory/i', $e->getMessage());
    }

    // Used by bin/ scripts so a long-running command doesn't keep a dead connection.
    public static function close(): void
    {
        self::$pdo = null;
    }
}
