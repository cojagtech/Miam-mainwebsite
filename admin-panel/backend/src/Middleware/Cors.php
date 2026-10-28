<?php
// CORS for /api/v1, same rules as backend-node/src/config/cors.js:
// CORS_ORIGIN origins are always allowed; in development any localhost port is too (Live Server).
// Requests without an Origin header (same-origin GETs, curl) pass through untouched.

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Config;
use Miam\Constants\HttpStatus;
use Miam\Http\ErrorHandler;
use Miam\Http\Request;
use Miam\Http\Response;

final class Cors
{
    private const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

    public static function isAllowedOrigin(string $origin): bool
    {
        $config = Config::get();
        if (in_array($origin, $config->corsOrigins, true)) return true;
        if ($config->isProd) return false;
        $host = parse_url($origin, PHP_URL_HOST);
        // parse_url keeps the brackets of IPv6 hosts ("[::1]"), matching LOCAL_HOSTS.
        return is_string($host) && in_array(strtolower($host), self::LOCAL_HOSTS, true);
    }

    public function __invoke(Request $req, callable $next): Response
    {
        $origin = $req->header('origin');
        if ($origin === null || !self::isAllowedOrigin($origin)) return $next($req);

        $decorate = static fn (Response $res): Response => $res
            ->header('Access-Control-Allow-Origin', $origin)
            ->header('Access-Control-Allow-Credentials', 'true')
            ->header('Vary', 'Origin');

        // Preflight: answered here, like the cors package.
        if ($req->method === 'OPTIONS') {
            return $decorate(new Response(HttpStatus::NO_CONTENT))
                ->header('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE')
                ->header('Access-Control-Allow-Headers', 'Content-Type')
                ->header('Access-Control-Max-Age', '600');
        }
        // Errors keep the CORS headers too, so the admin UI can read the message.
        try {
            $res = $next($req);
        } catch (\Throwable $e) {
            $res = ErrorHandler::respond($e, $req);
        }
        return $decorate($res);
    }
}
