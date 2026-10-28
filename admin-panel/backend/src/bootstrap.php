<?php
// Loaded first by public/index.php and every bin/ script: autoloader and PHP settings.
// Classes live under src/ as Miam\<Folder>\<Class> → src/<Folder>/<Class>.php.

declare(strict_types=1);

const BACKEND_ROOT = __DIR__ . '/..';

// Errors are logged and turned into JSON by the kernel, never printed into a response.
ini_set('display_errors', '0');
error_reporting(E_ALL);
mb_internal_encoding('UTF-8');
date_default_timezone_set('UTC');

spl_autoload_register(static function (string $class): void {
    if (!str_starts_with($class, 'Miam\\')) return;
    $file = __DIR__ . '/' . str_replace('\\', '/', substr($class, 5)) . '.php';
    if (is_file($file)) require $file;
});

// Notices and warnings become exceptions, so nothing fails silently.
set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) return false;
    throw new ErrorException($message, 0, $severity, $file, $line);
});
