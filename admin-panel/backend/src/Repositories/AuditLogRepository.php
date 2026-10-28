<?php
// miam_audit_log — append-only.

declare(strict_types=1);

namespace Miam\Repositories;

use Miam\Providers\Database;

final class AuditLogRepository
{
    /** @param array{action: string, admin?: ?array, ip?: ?string, requestId?: ?string, details?: array} $entry */
    public static function create(array $entry): void
    {
        $admin = $entry['admin'] ?? null;
        Database::run(
            'INSERT INTO miam_audit_log (action, admin_id, admin_email, ip, request_id, details) VALUES (?, ?, ?, ?, ?, ?)',
            [
                $entry['action'],
                $admin['id'] ?? null,
                $admin['email'] ?? null,
                $entry['ip'] ?? null,
                $entry['requestId'] ?? null,
                json_encode((object) ($entry['details'] ?? []), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ],
        );
    }

    // Returns how many entries were removed.
    public static function deleteOlderThan(int $days): int
    {
        return Database::affected('DELETE FROM miam_audit_log WHERE created_at < CURRENT_TIMESTAMP(3) - INTERVAL ? DAY', [$days]);
    }
}
