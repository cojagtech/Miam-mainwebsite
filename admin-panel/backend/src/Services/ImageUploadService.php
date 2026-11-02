<?php
// Stores images uploaded from the editor in the public site, as
//
//   <SITE_ROOT>/new-images/27-09-2026/green-gadchiroli-143205-a1b2c3.jpg
//
// i.e. new-images/<DD-MM-YYYY>/<name from the original file>-<HHMMSS>-<6 random hex>.<ext>,
// lower-case only, with the date and time in India. The extension comes from the file's real
// type, never from its name, so an upload can't end up as anything but an image file.
//
// Uploaded files are never overwritten or deleted: Version history restores earlier HTML, and
// that HTML has to find every image it ever pointed to. Uploading doesn't touch any section;
// the path goes live when a section is saved with it, through ContentService as usual.

declare(strict_types=1);

namespace Miam\Services;

use Miam\Constants\Auth;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Http\Request;
use Miam\Providers\SiteFs;
use Miam\Repositories\AuditLogRepository;
use Miam\Support\Logger;

final class ImageUploadService
{
    private const FIELD = 'image';
    private const FOLDER = 'new-images'; // inside SITE_ROOT
    private const URL_PREFIX = '/frontend/';
    private const MAX_BYTES = 5 * 1024 * 1024;
    private const MAX_NAME_LENGTH = 40;
    private const TIMEZONE = 'Asia/Kolkata';

    private const EXTENSIONS = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif'];

    public static function store(Request $req, array $ctx): array
    {
        $upload = self::receivedFile($req);
        $bytes = (int) $upload['size'];

        $info = @getimagesize($upload['tmp_name']);
        $extension = $info ? (self::EXTENSIONS[$info[2]] ?? null) : null;
        if (!$extension || $info[0] < 1 || $info[1] < 1) {
            throw new ApiError(HttpStatus::UNPROCESSABLE_ENTITY, Messages::IMAGE_INVALID);
        }

        $relativePath = self::newPath((string) $upload['name'], $extension);
        SiteFs::moveUpload($upload['tmp_name'], $relativePath);

        // Best effort, like the audit of a save: the file is already stored.
        try {
            AuditLogRepository::create([
                'action' => Auth::AUDIT_IMAGE_UPLOAD,
                'admin' => $req->admin,
                'details' => ['file' => $relativePath, 'bytes' => $bytes],
            ] + $ctx);
        } catch (\Throwable $e) {
            Logger::error('Could not write audit log', ['err' => $e]);
        }

        return ['path' => self::URL_PREFIX . $relativePath, 'bytes' => $bytes, 'width' => $info[0], 'height' => $info[1]];
    }

    // The upload as PHP received it, or a message saying why there is none.
    private static function receivedFile(Request $req): array
    {
        $upload = $req->files[self::FIELD] ?? null;

        // A body over post_max_size reaches the script with no files at all.
        if ($upload === null && $req->files === [] && (int) ($req->header('content-length') ?? 0) > 0) {
            throw new ApiError(HttpStatus::PAYLOAD_TOO_LARGE, self::tooLargeMessage((string) ini_get('post_max_size')));
        }
        if (!is_array($upload) || !is_int($upload['error'] ?? null)) {
            throw new ApiError(HttpStatus::BAD_REQUEST, Messages::IMAGE_MISSING);
        }

        switch ($upload['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_NO_FILE:
                throw new ApiError(HttpStatus::BAD_REQUEST, Messages::IMAGE_MISSING);
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new ApiError(HttpStatus::PAYLOAD_TOO_LARGE, self::tooLargeMessage((string) ini_get('upload_max_filesize')));
            case UPLOAD_ERR_PARTIAL:
                throw new ApiError(HttpStatus::BAD_REQUEST, Messages::IMAGE_UPLOAD_INCOMPLETE);
            default:
                throw new \RuntimeException("PHP could not receive the upload (error {$upload['error']})");
        }

        if ($upload['size'] > self::MAX_BYTES) {
            throw new ApiError(HttpStatus::PAYLOAD_TOO_LARGE, self::tooLargeMessage((self::MAX_BYTES / 1024 / 1024) . ' MB'));
        }
        return $upload;
    }

    private static function tooLargeMessage(string $limit): string
    {
        return "The image is too large. The limit is $limit.";
    }

    private static function newPath(string $originalName, string $extension): string
    {
        $now = new \DateTimeImmutable('now', new \DateTimeZone(self::TIMEZONE));
        $folder = self::FOLDER . '/' . $now->format('d-m-Y');
        $name = self::slug($originalName) . '-' . $now->format('His');

        do {
            $path = "$folder/$name-" . bin2hex(random_bytes(3)) . ".$extension";
        } while (SiteFs::exists($path));
        return $path;
    }

    // "My Photo (1).JPG" → "my-photo-1"; "image" when nothing usable is left.
    private static function slug(string $originalName): string
    {
        $stem = pathinfo(str_replace('\\', '/', $originalName), PATHINFO_FILENAME);
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($stem)), '-');
        $slug = rtrim(substr($slug, 0, self::MAX_NAME_LENGTH), '-');
        return $slug !== '' ? $slug : 'image';
    }
}
