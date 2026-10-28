<?php
// miam_rate_limits — fixed-window request counters per key, like express-rate-limit's memory store.

declare(strict_types=1);

namespace Miam\Repositories;

use Miam\Providers\Database;

final class RateLimitsRepository
{
    // Counts one hit for $key and returns the count and seconds until the window resets.
    // A window that has ended starts again at 1.
    /** @return array{hits: int, resetIn: int} */
    public static function hit(string $key, int $windowSeconds): array
    {
        Database::run(
            'INSERT INTO miam_rate_limits (rl_key, hits, reset_at)
             VALUES (?, 1, CURRENT_TIMESTAMP(3) + INTERVAL ? SECOND)
             ON DUPLICATE KEY UPDATE
               hits = IF(reset_at <= CURRENT_TIMESTAMP(3), 1, hits + 1),
               reset_at = IF(reset_at <= CURRENT_TIMESTAMP(3), VALUES(reset_at), reset_at)',
            [$key, $windowSeconds],
        );
        $row = Database::one(
            'SELECT hits, GREATEST(1, CEIL(TIMESTAMPDIFF(MICROSECOND, CURRENT_TIMESTAMP(3), reset_at) / 1000000)) AS reset_in
             FROM miam_rate_limits WHERE rl_key = ?',
            [$key],
        );
        return ['hits' => (int) ($row['hits'] ?? 1), 'resetIn' => (int) ($row['reset_in'] ?? $windowSeconds)];
    }

    public static function deleteExpired(): int
    {
        return Database::affected('DELETE FROM miam_rate_limits WHERE reset_at <= CURRENT_TIMESTAMP(3)');
    }
}
