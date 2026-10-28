<?php

declare(strict_types=1);

namespace Miam\Support;

final class Paths
{
    // Joins and normalises a path against a base, like Node's path.resolve(base, target).
    // Works for paths that don't exist yet (unlike realpath) and for Windows drive letters.
    public static function resolve(string $base, string $target): string
    {
        $target = str_replace('\\', '/', $target);
        $isAbsolute = str_starts_with($target, '/') || preg_match('#^[A-Za-z]:/#', $target);
        $path = $isAbsolute ? $target : rtrim(str_replace('\\', '/', $base), '/') . '/' . $target;

        $prefix = '';
        if (preg_match('#^([A-Za-z]:)(/.*)?$#', $path, $m)) {
            $prefix = $m[1];
            $path = $m[2] ?? '/';
        }

        $parts = [];
        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.') continue;
            if ($segment === '..') {
                array_pop($parts);
                continue;
            }
            $parts[] = $segment;
        }
        return $prefix . '/' . implode('/', $parts);
    }

    // True when $path is $root itself or inside it (both already normalised).
    public static function isInside(string $root, string $path): bool
    {
        $root = rtrim($root, '/');
        $caseless = DIRECTORY_SEPARATOR === '\\';
        $a = $caseless ? strtolower($root) : $root;
        $b = $caseless ? strtolower($path) : $path;
        return $b === $a || str_starts_with($b, $a . '/');
    }
}
