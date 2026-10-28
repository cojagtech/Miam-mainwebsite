<?php
// Serves files from a folder, like express.static: index.html for folders (with a redirect
// to add the trailing slash), dotfiles hidden, ETag / Last-Modified with 304, and byte
// ranges (videos in the site preview). Used for /admin (the admin UI) and, in development
// without SITE_URL, for /frontend (the public site).

declare(strict_types=1);

namespace Miam\Http;

use Miam\Constants\HttpStatus;
use Miam\Support\Paths;

final class StaticFiles
{
    private const TYPES = [
        'html' => 'text/html; charset=utf-8', 'htm' => 'text/html; charset=utf-8',
        'css' => 'text/css; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'mjs' => 'text/javascript; charset=utf-8',
        'json' => 'application/json; charset=utf-8', 'txt' => 'text/plain; charset=utf-8', 'xml' => 'application/xml',
        'svg' => 'image/svg+xml', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'gif' => 'image/gif',
        'webp' => 'image/webp', 'avif' => 'image/avif', 'ico' => 'image/x-icon',
        'woff' => 'font/woff', 'woff2' => 'font/woff2', 'ttf' => 'font/ttf', 'otf' => 'font/otf',
        'mp4' => 'video/mp4', 'webm' => 'video/webm', 'mp3' => 'audio/mpeg', 'pdf' => 'application/pdf',
    ];

    // $mount is the URL prefix (e.g. "/admin"); null when the path isn't a servable file.
    public static function serve(Request $req, string $mount, string $root): ?Response
    {
        if (!in_array($req->method, ['GET', 'HEAD'], true)) return null;

        $rel = substr($req->path, strlen($mount));
        $decoded = rawurldecode($rel);
        if (str_contains($decoded, "\0")) return null;

        $segments = array_filter(explode('/', str_replace('\\', '/', $decoded)), 'strlen');
        foreach ($segments as $segment) {
            if ($segment === '..' || str_starts_with($segment, '.')) return null; // no traversal, no dotfiles
        }

        $root = Paths::resolve($root, '.');
        $target = Paths::resolve($root, implode('/', $segments));
        if (!Paths::isInside($root, $target)) return null;

        if (is_dir($target)) {
            if (!str_ends_with($req->path, '/')) {
                $query = parse_url($req->originalUrl, PHP_URL_QUERY);
                return Response::redirect($req->path . '/' . ($query ? "?$query" : ''), HttpStatus::MOVED_PERMANENTLY);
            }
            $target .= '/index.html';
        }
        if (!is_file($target)) return null;

        $size = (int) filesize($target);
        $mtime = (int) filemtime($target);
        $etag = sprintf('W/"%x-%x"', $size, $mtime);
        $lastModified = gmdate('D, d M Y H:i:s', $mtime) . ' GMT';
        $type = self::TYPES[strtolower(pathinfo($target, PATHINFO_EXTENSION))] ?? 'application/octet-stream';

        $base = static fn (Response $r): Response => $r
            ->header('ETag', $etag)
            ->header('Last-Modified', $lastModified)
            ->header('Cache-Control', 'public, max-age=0')
            ->header('Accept-Ranges', 'bytes');

        $ifNoneMatch = $req->header('if-none-match');
        $ifModifiedSince = $req->header('if-modified-since');
        if (($ifNoneMatch !== null && in_array($etag, array_map('trim', explode(',', $ifNoneMatch)), true))
            || ($ifNoneMatch === null && $ifModifiedSince !== null && strtotime($ifModifiedSince) >= $mtime)) {
            return $base(new Response(HttpStatus::NOT_MODIFIED));
        }

        $range = null;
        $rangeHeader = $req->header('range');
        if ($rangeHeader !== null && $size > 0 && preg_match('/^bytes=(\d*)-(\d*)$/', trim($rangeHeader), $m) && ($m[1] !== '' || $m[2] !== '')) {
            if ($m[1] === '') {
                $range = [max(0, $size - (int) $m[2]), $size - 1];
            } else {
                $range = [(int) $m[1], $m[2] === '' ? $size - 1 : min((int) $m[2], $size - 1)];
            }
            if ($range[0] > $range[1] || $range[0] >= $size) {
                return $base(new Response(HttpStatus::RANGE_NOT_SATISFIABLE))->header('Content-Range', "bytes */$size");
            }
        }

        $res = $base(Response::file($target, $type, $range));
        if ($range) $res->header('Content-Range', "bytes {$range[0]}-{$range[1]}/$size");
        return $res;
    }
}
