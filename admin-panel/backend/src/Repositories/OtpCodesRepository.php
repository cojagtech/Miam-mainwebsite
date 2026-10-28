<?php
// miam_otp_codes — one pending code per (purpose, email). Times come from the database clock.
//
// Every check-and-change runs in a transaction with a row lock (SELECT … FOR UPDATE), so two
// requests at once can't both pass the resend cooldown or both use one code. (The Postgres
// version used single conditional statements; MySQL 5.7 has no RETURNING, hence the locks.)

declare(strict_types=1);

namespace Miam\Repositories;

use Miam\Providers\Database;

final class OtpCodesRepository
{
    private const DEADLOCK = 1213;
    private const LOCK_WAIT_TIMEOUT = 1205;

    /**
     * Stores a new code unless one was sent less than $cooldownSeconds ago and is still valid.
     * @return array{saved: bool, waitSeconds?: int}
     */
    public static function upsert(string $purpose, string $email, string $codeHash, array $meta, int $ttlSeconds, int $cooldownSeconds): array
    {
        try {
            return Database::transaction(static function () use ($purpose, $email, $codeHash, $meta, $ttlSeconds, $cooldownSeconds): array {
                $row = Database::one(
                    'SELECT GREATEST(1, CEIL(TIMESTAMPDIFF(MICROSECOND, CURRENT_TIMESTAMP(3), sent_at + INTERVAL ? SECOND) / 1000000)) AS wait,
                            (expires_at > CURRENT_TIMESTAMP(3) AND sent_at > CURRENT_TIMESTAMP(3) - INTERVAL ? SECOND) AS blocked
                     FROM miam_otp_codes WHERE purpose = ? AND email = ? FOR UPDATE',
                    [$cooldownSeconds, $cooldownSeconds, $purpose, $email],
                );
                if ($row && (int) $row['blocked'] === 1) return ['saved' => false, 'waitSeconds' => (int) $row['wait']];

                Database::run(
                    'INSERT INTO miam_otp_codes (purpose, email, code_hash, meta, attempts, sent_at, expires_at)
                     VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3) + INTERVAL ? SECOND)
                     ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), meta = VALUES(meta), attempts = 0,
                                             sent_at = VALUES(sent_at), expires_at = VALUES(expires_at)',
                    [$purpose, $email, $codeHash, self::encodeMeta($meta), $ttlSeconds],
                );
                return ['saved' => true];
            });
        } catch (\PDOException $e) {
            // Two first requests for the same email at the same moment: the loser just waits.
            if (in_array($e->errorInfo[1] ?? null, [self::DEADLOCK, self::LOCK_WAIT_TIMEOUT], true)) {
                return ['saved' => false, 'waitSeconds' => max(1, $cooldownSeconds)];
            }
            throw $e;
        }
    }

    /** @return array{code_hash: string, meta: array, attempts: int}|null */
    public static function findValid(string $purpose, string $email): ?array
    {
        $row = Database::one(
            'SELECT code_hash, meta, attempts FROM miam_otp_codes
             WHERE purpose = ? AND email = ? AND expires_at > CURRENT_TIMESTAMP(3)',
            [$purpose, $email],
        );
        if (!$row) return null;
        return ['code_hash' => $row['code_hash'], 'meta' => self::decodeMeta($row['meta']), 'attempts' => (int) $row['attempts']];
    }

    // Deletes the code only if the hash still matches, and returns its meta — so of two
    // simultaneous correct submissions only one succeeds.
    public static function consume(string $purpose, string $email, string $codeHash): ?array
    {
        return Database::transaction(static function () use ($purpose, $email, $codeHash): ?array {
            $row = Database::one(
                'SELECT meta FROM miam_otp_codes
                 WHERE purpose = ? AND email = ? AND code_hash = ? AND expires_at > CURRENT_TIMESTAMP(3) FOR UPDATE',
                [$purpose, $email, $codeHash],
            );
            if (!$row) return null;
            Database::run('DELETE FROM miam_otp_codes WHERE purpose = ? AND email = ?', [$purpose, $email]);
            return self::decodeMeta($row['meta']);
        });
    }

    // Counts a wrong attempt; deletes the code once $maxAttempts is reached.
    // Returns attempts left (0 means the code is gone).
    public static function recordFailedAttempt(string $purpose, string $email, int $maxAttempts): int
    {
        return Database::transaction(static function () use ($purpose, $email, $maxAttempts): int {
            $row = Database::one('SELECT attempts FROM miam_otp_codes WHERE purpose = ? AND email = ? FOR UPDATE', [$purpose, $email]);
            $attempts = $row ? (int) $row['attempts'] + 1 : $maxAttempts;
            if ($attempts >= $maxAttempts) {
                self::delete($purpose, $email);
                return 0;
            }
            Database::run('UPDATE miam_otp_codes SET attempts = ? WHERE purpose = ? AND email = ?', [$attempts, $purpose, $email]);
            return $maxAttempts - $attempts;
        });
    }

    public static function delete(string $purpose, string $email): void
    {
        Database::run('DELETE FROM miam_otp_codes WHERE purpose = ? AND email = ?', [$purpose, $email]);
    }

    public static function deleteExpired(): int
    {
        return Database::affected('DELETE FROM miam_otp_codes WHERE expires_at <= CURRENT_TIMESTAMP(3)');
    }

    private static function encodeMeta(array $meta): string
    {
        return json_encode((object) $meta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    private static function decodeMeta(?string $json): array
    {
        $meta = json_decode((string) $json, true);
        return is_array($meta) ? $meta : [];
    }
}
