<?php
// Per-file lock: saves and restores of the same component file run one after another.
// Uses flock() on a lock file in storage/locks, so it works across PHP processes (the Node
// version's in-memory lock only worked inside one process).

declare(strict_types=1);

namespace Miam\Providers;

use Miam\Config;

final class FileLock
{
    /**
     * @template T
     * @param callable(): T $task
     * @return T
     */
    public static function withLock(string $filePath, callable $task): mixed
    {
        $dir = Config::get()->paths['storage'] . '/locks';
        if (!is_dir($dir)) @mkdir($dir, 0750, true);
        $handle = fopen($dir . '/' . sha1(strtolower($filePath)) . '.lock', 'c');
        if ($handle === false) throw new \RuntimeException('Could not open the lock file in storage/locks');

        try {
            if (!flock($handle, LOCK_EX)) throw new \RuntimeException('Could not lock ' . $filePath);
            return $task();
        } finally {
            flock($handle, LOCK_UN);
            fclose($handle);
        }
    }
}
