<?php
// JSON-lines log in storage/logs/app-YYYY-MM-DD.log (UTC dates), like pino in the Node version.
// In development each line is also printed to stderr in a short readable form, so it shows in
// the `php -S` terminal. Never log codes, tokens, cookies or request bodies.

declare(strict_types=1);

namespace Miam\Support;

final class Logger
{
    private const LEVELS = ['trace' => 10, 'debug' => 20, 'info' => 30, 'warn' => 40, 'error' => 50, 'fatal' => 60, 'silent' => 100];

    private static int $threshold = 30;
    private static string $dir = BACKEND_ROOT . '/storage/logs';
    private static bool $pretty = false;
    /** @var array<string, mixed> */
    private static array $base = [];

    public static function configure(string $level, string $dir, bool $pretty): void
    {
        self::$threshold = self::LEVELS[$level] ?? 30;
        self::$dir = $dir;
        self::$pretty = $pretty;
    }

    // Fields added to every line from now on (e.g. the request id).
    public static function withBase(array $fields): void
    {
        self::$base = $fields + self::$base;
    }

    public static function trace(string $msg, array $ctx = []): void { self::write('trace', $msg, $ctx); }
    public static function debug(string $msg, array $ctx = []): void { self::write('debug', $msg, $ctx); }
    public static function info(string $msg, array $ctx = []): void { self::write('info', $msg, $ctx); }
    public static function warn(string $msg, array $ctx = []): void { self::write('warn', $msg, $ctx); }
    public static function error(string $msg, array $ctx = []): void { self::write('error', $msg, $ctx); }
    public static function fatal(string $msg, array $ctx = []): void { self::write('fatal', $msg, $ctx); }

    public static function write(string $level, string $msg, array $ctx = []): void
    {
        if ((self::LEVELS[$level] ?? 0) < self::$threshold) return;

        if (isset($ctx['err']) && $ctx['err'] instanceof \Throwable) {
            $ctx['err'] = self::serializeError($ctx['err']);
        }
        $entry = ['level' => $level, 'time' => gmdate('Y-m-d\TH:i:s\Z')] + self::$base + $ctx + ['msg' => $msg];
        $line = json_encode($entry, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PARTIAL_OUTPUT_ON_ERROR);

        try {
            if (!is_dir(self::$dir)) @mkdir(self::$dir, 0750, true);
            @file_put_contents(self::$dir . '/app-' . gmdate('Y-m-d') . '.log', $line . "\n", FILE_APPEND | LOCK_EX);
        } catch (\Throwable) {
            // logging must never break a request
        }

        if (self::$pretty) {
            $extra = isset($ctx['err']['message']) ? ' — ' . $ctx['err']['message'] : '';
            @file_put_contents('php://stderr', sprintf("[%s] %s %s%s\n", gmdate('H:i:s'), strtoupper($level), $msg, $extra));
        }
    }

    /** @return array<string, mixed> */
    private static function serializeError(\Throwable $e): array
    {
        $out = [
            'type' => $e::class,
            'message' => $e->getMessage(),
            'code' => $e->getCode(),
            'at' => $e->getFile() . ':' . $e->getLine(),
            'stack' => $e->getTraceAsString(),
        ];
        if ($e->getPrevious()) $out['cause'] = self::serializeError($e->getPrevious());
        return $out;
    }
}
