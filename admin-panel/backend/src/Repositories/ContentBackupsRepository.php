<?php
// miam_content_backups — version history of edited site files (one row per save/restore).

declare(strict_types=1);

namespace Miam\Repositories;

use Miam\Providers\Database;
use Miam\Support\Time;
use Miam\Support\Uuid;

final class ContentBackupsRepository
{
    private const SUMMARY_COLUMNS = 'id, created_at, admin_email, page_id, section_id, changed_keys, action, restored_from';

    private static function toSummary(array $row): array
    {
        $keys = json_decode((string) $row['changed_keys'], true);
        return [
            'id' => $row['id'],
            'createdAt' => Time::iso($row['created_at']),
            'adminEmail' => $row['admin_email'],
            'pageId' => $row['page_id'],
            'sectionId' => $row['section_id'],
            'changedKeys' => is_array($keys) ? $keys : [],
            'action' => $row['action'],
            'restoredFrom' => $row['restored_from'],
        ];
    }

    /** @param array{filePath: string, pageId: string, sectionId: string, content: string, shaBefore: string, shaAfter: string, changedKeys?: list<string>, admin?: ?array, action?: string, restoredFrom?: ?string} $e */
    public static function create(array $e): string
    {
        $id = Uuid::v4();
        Database::run(
            'INSERT INTO miam_content_backups
               (id, file_path, page_id, section_id, content, sha256_before, sha256_after, size_bytes,
                changed_keys, admin_id, admin_email, action, restored_from)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $id,
                $e['filePath'],
                $e['pageId'],
                $e['sectionId'],
                $e['content'],
                $e['shaBefore'],
                $e['shaAfter'],
                strlen($e['content']),
                json_encode(array_values($e['changedKeys'] ?? []), JSON_UNESCAPED_UNICODE),
                $e['admin']['id'] ?? null,
                $e['admin']['email'] ?? null,
                $e['action'] ?? 'update',
                $e['restoredFrom'] ?? null,
            ],
        );
        return $id;
    }

    // Newest first, without the file content.
    public static function listByFile(string $filePath, int $limit = 50): array
    {
        $rows = Database::all(
            'SELECT ' . self::SUMMARY_COLUMNS . ' FROM miam_content_backups
             WHERE file_path = ? ORDER BY created_at DESC, id DESC LIMIT ' . max(1, $limit),
            [$filePath],
        );
        return array_map(self::toSummary(...), $rows);
    }

    public static function countByFile(string $filePath): int
    {
        return (int) Database::one('SELECT COUNT(*) AS n FROM miam_content_backups WHERE file_path = ?', [$filePath])['n'];
    }

    public static function findWithContent(string $id): ?array
    {
        $row = Database::one('SELECT ' . self::SUMMARY_COLUMNS . ', file_path, content FROM miam_content_backups WHERE id = ?', [$id]);
        return $row ? self::toSummary($row) + ['filePath' => $row['file_path'], 'content' => $row['content']] : null;
    }

    // Keeps the newest $keep versions of a file; returns how many were removed.
    // (MySQL 5.7 can't use LIMIT inside IN (subquery), so the ids are fetched first.)
    public static function prune(string $filePath, int $keep): int
    {
        $ids = array_column(Database::all(
            'SELECT id FROM miam_content_backups WHERE file_path = ?
             ORDER BY created_at DESC, id DESC LIMIT 18446744073709551615 OFFSET ' . max(0, $keep),
            [$filePath],
        ), 'id');
        if (!$ids) return 0;
        return Database::affected(
            'DELETE FROM miam_content_backups WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')',
            $ids,
        );
    }

    // Keeps the newest $keep versions of every file; returns how many were removed.
    public static function pruneAll(int $keep): int
    {
        $removed = 0;
        $files = Database::all('SELECT file_path FROM miam_content_backups GROUP BY file_path HAVING COUNT(*) > ?', [$keep]);
        foreach ($files as $row) $removed += self::prune($row['file_path'], $keep);
        return $removed;
    }
}
