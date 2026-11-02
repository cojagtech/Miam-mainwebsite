<?php
// Reads and writes site component files, only inside SITE_ROOT.

declare(strict_types=1);

namespace Miam\Providers;

use Miam\Config;
use Miam\Constants\HttpStatus;
use Miam\Http\ApiError;
use Miam\Support\Paths;

final class SiteFs
{
    // Resolves a path relative to SITE_ROOT (e.g. "component/index/hero/hero.html") and refuses
    // anything outside it.
    public static function safeResolve(string $relativePath): string
    {
        if ($relativePath === '') throw new ApiError(HttpStatus::BAD_REQUEST, 'File path is required');
        $root = Config::get()->paths['siteRoot'];
        $clean = ltrim(str_replace('\\', '/', $relativePath), '/');
        $resolved = Paths::resolve($root, $clean);
        if (!Paths::isInside($root, $resolved) || $resolved === rtrim($root, '/')) {
            throw new ApiError(HttpStatus::BAD_REQUEST, 'Forbidden path: access outside site root is denied');
        }
        return $resolved;
    }

    public static function read(string $relativePath): string
    {
        $full = self::safeResolve($relativePath);
        if (!is_file($full)) throw new ApiError(HttpStatus::NOT_FOUND, "Component file not found: $relativePath");
        $content = file_get_contents($full);
        if ($content === false) throw new \RuntimeException("Could not read $relativePath");
        return $content;
    }

    // Writes to a temporary file next to the target, then renames it over the target, so a
    // reader never sees a half-written file. Keeps the original file's permissions.
    public static function writeAtomic(string $relativePath, string $content): void
    {
        $full = self::safeResolve($relativePath);
        $dir = dirname($full);
        if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
            throw new \RuntimeException("Could not create folder for $relativePath");
        }
        $perms = is_file($full) ? (fileperms($full) & 0777) : 0644;
        $tmp = $full . '.' . time() . '.' . bin2hex(random_bytes(3)) . '.tmp';

        if (file_put_contents($tmp, $content, LOCK_EX) !== strlen($content)) {
            @unlink($tmp);
            throw new \RuntimeException("Could not write $relativePath");
        }
        @chmod($tmp, $perms);
        if (!rename($tmp, $full)) {
            @unlink($tmp);
            throw new \RuntimeException("Could not replace $relativePath");
        }
    }

    public static function exists(string $relativePath): bool
    {
        return file_exists(self::safeResolve($relativePath));
    }

    // Moves a file PHP received in an upload into the site. Readable by the web server, whatever
    // permissions PHP gave the temporary file.
    public static function moveUpload(string $tmpPath, string $relativePath): void
    {
        $full = self::safeResolve($relativePath);
        $dir = dirname($full);
        if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
            throw new \RuntimeException("Could not create folder for $relativePath");
        }
        if (!move_uploaded_file($tmpPath, $full)) {
            throw new \RuntimeException("Could not store upload as $relativePath");
        }
        @chmod($full, 0644);
    }
}
