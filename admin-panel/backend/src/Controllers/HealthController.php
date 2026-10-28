<?php

declare(strict_types=1);

namespace Miam\Controllers;

use Miam\Constants\HttpStatus;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Providers\Database;
use Miam\Services\MigrationService;

final class HealthController
{
    // PHP extensions the backend needs; a missing one is reported here (names only, no versions).
    private const EXTENSIONS = ['pdo_mysql', 'openssl', 'mbstring', 'json', 'dom'];

    // { status: ok | degraded, database: ok | down, schema: ok | pending | changed | unknown, missingExtensions }
    public function check(Request $req): Response
    {
        $database = 'down';
        $schema = 'unknown';
        try {
            Database::one('select 1');
            $database = 'ok';
            $schema = MigrationService::schemaState();
        } catch (\Throwable) {
            // reported as down / unknown
        }

        $missing = array_values(array_filter(self::EXTENSIONS, static fn ($ext) => !extension_loaded($ext)));
        $ok = $database === 'ok' && $schema === 'ok' && !$missing;
        $status = $ok ? HttpStatus::OK : HttpStatus::SERVICE_UNAVAILABLE;

        return Response::api($status, [
            'status' => $ok ? 'ok' : 'degraded',
            'database' => $database,
            'schema' => $schema,
            'missingExtensions' => $missing,
        ]);
    }
}
