<?php
// Reading, saving and restoring the [data-cms] content of site sections
// (port of backend-node's content.service.js).
//
// Save:    lock file → checksum must match what the editor loaded (else 409) → validate values
//          against the file's real fields → keep only changed values → patch → check the
//          structure survived → store the old version in history (abort if that fails)
//          → write atomically → audit.
// Restore: same lock + checksum check; the current version goes into history first, so a
//          restore can itself be undone.
//
// $ctx is ['ip' => …, 'requestId' => …] for the audit log.

declare(strict_types=1);

namespace Miam\Services;

use Miam\Config;
use Miam\Constants\Auth;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Providers\FileLock;
use Miam\Providers\HtmlContent;
use Miam\Providers\SiteFs;
use Miam\Repositories\AuditLogRepository;
use Miam\Repositories\ContentBackupsRepository;
use Miam\Support\Logger;
use Miam\Validation\ContentFields;

final class ContentService
{
    /** @return array{page: array, section: array} */
    private static function resolve(string $pageId, string $sectionId): array
    {
        return PageService::findSection($pageId, $sectionId) ?? throw new ApiError(HttpStatus::NOT_FOUND, Messages::SECTION_NOT_FOUND);
    }

    private static function assertNotChanged(string $currentEtag, string $ifMatch): void
    {
        if (!hash_equals($currentEtag, strtolower($ifMatch))) throw new ApiError(HttpStatus::CONFLICT, Messages::CONTENT_CONFLICT);
    }

    private static function sectionState(string $pageId, string $sectionId, array $target, string $html): array
    {
        $extracted = HtmlContent::extractFields($html);
        return [
            'pageId' => $pageId,
            'pageLabel' => $target['page']['label'],
            'sectionId' => $sectionId,
            'sectionLabel' => $target['section']['label'],
            'file' => $target['section']['file'],
            'fields' => $extracted['fields'],
            'etag' => $extracted['etag'],
            'hasEditableFields' => $extracted['hasEditableFields'],
            'historyCount' => ContentBackupsRepository::countByFile($target['section']['file']),
        ];
    }

    private static function storeVersion(array $entry): void
    {
        try {
            ContentBackupsRepository::create($entry);
        } catch (\Throwable $e) {
            Logger::error('Could not store content backup', ['err' => $e, 'file' => $entry['filePath']]);
            throw new ApiError(HttpStatus::SERVICE_UNAVAILABLE, Messages::BACKUP_FAILED);
        }
    }

    // History pruning and audit are best effort: the file is already saved.
    private static function afterWrite(string $filePath, array $audit): void
    {
        try {
            ContentBackupsRepository::prune($filePath, Config::get()->backupKeep);
        } catch (\Throwable $e) {
            Logger::warn('Could not prune content history', ['err' => $e, 'filePath' => $filePath]);
        }
        try {
            AuditLogRepository::create($audit);
        } catch (\Throwable $e) {
            Logger::error('Could not write audit log', ['err' => $e]);
        }
    }

    public static function getSection(string $pageId, string $sectionId): array
    {
        $target = self::resolve($pageId, $sectionId);
        return self::sectionState($pageId, $sectionId, $target, SiteFs::read($target['section']['file']));
    }

    public static function saveSection(string $pageId, string $sectionId, array $updates, string $ifMatch, array $admin, array $ctx): array
    {
        $target = self::resolve($pageId, $sectionId);
        $file = $target['section']['file'];

        return FileLock::withLock($file, static function () use ($pageId, $sectionId, $updates, $ifMatch, $admin, $ctx, $target, $file): array {
            $html = SiteFs::read($file);
            $before = HtmlContent::extractFields($html);
            self::assertNotChanged($before['etag'], $ifMatch);

            $errors = ContentFields::validate($before['fields'], $updates);
            if ($errors) throw new ApiError(HttpStatus::UNPROCESSABLE_ENTITY, Messages::VALIDATION_FAILED, $errors);

            $byKey = [];
            foreach ($before['fields'] as $f) $byKey[$f['key']] = $f;
            $changed = [];
            foreach ($updates as $key => $value) {
                if (!HtmlContent::isUnchanged($byKey[$key], $value)) $changed[(string) $key] = $value;
            }
            $changedKeys = array_keys($changed);
            if (!$changedKeys) {
                return self::sectionState($pageId, $sectionId, $target, $html) + ['saved' => false];
            }

            $patched = HtmlContent::patchFields($html, $changed);

            // Every field must still be there, and the untouched ones must be untouched.
            $after = HtmlContent::extractFields($patched);
            $afterByKey = [];
            foreach ($after['fields'] as $f) $afterByKey[$f['key']] = $f;
            $structureOk = count($after['fields']) === count($before['fields']);
            foreach ($before['fields'] as $f) {
                if (!$structureOk) break;
                $structureOk = isset($afterByKey[$f['key']])
                    && (in_array($f['key'], $changedKeys, true) || $afterByKey[$f['key']]['value'] === $f['value']);
            }
            if (!$structureOk) {
                Logger::error('Patch would change section structure; save aborted', ['file' => $file, 'changedKeys' => $changedKeys]);
                throw new ApiError(HttpStatus::UNPROCESSABLE_ENTITY, Messages::CONTENT_STRUCTURE_CHANGED);
            }

            self::storeVersion([
                'filePath' => $file,
                'pageId' => $pageId,
                'sectionId' => $sectionId,
                'content' => $html,
                'shaBefore' => $before['etag'],
                'shaAfter' => $after['etag'],
                'changedKeys' => $changedKeys,
                'admin' => $admin,
            ]);
            SiteFs::writeAtomic($file, $patched);

            self::afterWrite($file, [
                'action' => Auth::AUDIT_CONTENT_UPDATE,
                'admin' => $admin,
                'details' => ['pageId' => $pageId, 'sectionId' => $sectionId, 'file' => $file, 'keys' => $changedKeys],
            ] + $ctx);

            return self::sectionState($pageId, $sectionId, $target, $patched) + ['saved' => true, 'changedKeys' => $changedKeys];
        });
    }

    public static function listHistory(string $pageId, string $sectionId): array
    {
        $file = self::resolve($pageId, $sectionId)['section']['file'];
        return ['file' => $file, 'versions' => ContentBackupsRepository::listByFile($file)];
    }

    public static function restoreVersion(string $pageId, string $sectionId, string $backupId, string $ifMatch, array $admin, array $ctx): array
    {
        $target = self::resolve($pageId, $sectionId);
        $file = $target['section']['file'];

        return FileLock::withLock($file, static function () use ($pageId, $sectionId, $backupId, $ifMatch, $admin, $ctx, $target, $file): array {
            $html = SiteFs::read($file);
            $currentEtag = hash('sha256', $html);
            self::assertNotChanged($currentEtag, $ifMatch);

            $version = ContentBackupsRepository::findWithContent($backupId);
            if (!$version || $version['filePath'] !== $file) throw new ApiError(HttpStatus::NOT_FOUND, Messages::VERSION_NOT_FOUND);

            self::storeVersion([
                'filePath' => $file,
                'pageId' => $pageId,
                'sectionId' => $sectionId,
                'content' => $html,
                'shaBefore' => $currentEtag,
                'shaAfter' => hash('sha256', $version['content']),
                'admin' => $admin,
                'action' => 'restore',
                'restoredFrom' => $version['id'],
            ]);
            SiteFs::writeAtomic($file, $version['content']);

            self::afterWrite($file, [
                'action' => Auth::AUDIT_CONTENT_RESTORE,
                'admin' => $admin,
                'details' => ['pageId' => $pageId, 'sectionId' => $sectionId, 'file' => $file, 'versionId' => $version['id'], 'versionDate' => $version['createdAt']],
            ] + $ctx);

            return self::sectionState($pageId, $sectionId, $target, $version['content']);
        });
    }
}
