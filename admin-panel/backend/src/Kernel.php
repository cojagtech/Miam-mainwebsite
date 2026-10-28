<?php
// Handles one HTTP request from start to finish, in the same order as the Node version's
// express.loader.js:
//
//   request id → /frontend (dev site preview, no CSP) → security headers →
//   /admin (admin UI) · / → /admin/ · /api/v1 (CORS → rate limit → origin check → routes) → 404
//
// Any exception becomes the JSON error format; every request is logged as one line.

declare(strict_types=1);

namespace Miam;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ErrorHandler;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Http\Router;
use Miam\Http\StaticFiles;
use Miam\Middleware\Cors;
use Miam\Middleware\OriginCheck;
use Miam\Middleware\RateLimit;
use Miam\Middleware\SecurityHeaders;
use Miam\Services\MigrationService;
use Miam\Support\Logger;
use Miam\Support\Uuid;

final class Kernel
{
    public static function handle(): void
    {
        $started = hrtime(true);

        try {
            $config = Config::get();
        } catch (ConfigException $e) {
            self::configFailure($e);
            return;
        }

        Logger::configure($config->logLevel, $config->paths['storage'] . '/logs', !$config->isProd && PHP_SAPI === 'cli-server');

        $req = Request::fromGlobals($config->trustProxy);
        $incoming = $req->header('x-request-id');
        $req->id = $incoming !== null && preg_match('/^[\w-]{8,64}$/', $incoming) ? $incoming : Uuid::v4();
        Logger::withBase(['reqId' => $req->id]);

        try {
            $res = self::dispatch($req, $config);
        } catch (\Throwable $e) {
            $res = SecurityHeaders::apply(ErrorHandler::respond($e, $req));
        }
        $res->header('x-request-id', $req->id);
        $res->send($req->method === 'HEAD');

        $ms = (int) round((hrtime(true) - $started) / 1e6);
        Logger::write($res->status >= 500 ? 'error' : 'info', "{$req->method} {$req->originalUrl} {$res->status} {$ms}ms");
    }

    private static function dispatch(Request $req, Config $config): Response
    {
        // Without SITE_URL this server also serves the public site (for previews), at the same
        // /frontend/... paths the site links to — without the admin's strict CSP, which would
        // block the site's own inline scripts and embeds.
        if ($config->siteUrl === null && self::under($req->path, '/frontend')) {
            $site = StaticFiles::serve($req, '/frontend', $config->paths['siteRoot']);
            if ($site) return $site;
        }

        try {
            $res = self::app($req);
        } catch (\Throwable $e) {
            $res = ErrorHandler::respond($e, $req);
        }
        return SecurityHeaders::apply($res);
    }

    private static function app(Request $req): Response
    {
        if (self::under($req->path, '/admin')) {
            return StaticFiles::serve($req, '/admin', Config::get()->paths['adminFrontend']) ?? throw ErrorHandler::notFound($req);
        }
        if ($req->method === 'GET' || $req->method === 'HEAD') {
            if ($req->path === '/favicon.ico') return new Response(HttpStatus::NO_CONTENT);
            if ($req->path === '/') return Response::redirect('/admin/');
        }
        if (self::under($req->path, '/api/v1')) {
            $req->body(); // parse up front like express.json(): bad JSON is a 400 on any route
            $router = Routes::build();
            $pipeline = Router::pipeline(
                [new Cors(), RateLimit::api(), new OriginCheck()],
                static function (Request $r) use ($router): Response {
                    // Refuse to work against an outdated schema (health reports it instead).
                    if (!preg_match('#^/api/v1/health/?$#i', $r->path)) MigrationService::assertUpToDate();
                    return $router->dispatch($r) ?? throw ErrorHandler::notFound($r);
                },
            );
            return $pipeline($req);
        }
        throw ErrorHandler::notFound($req);
    }

    // True when $path is $prefix or below it (case-insensitive, like Express mounts).
    private static function under(string $path, string $prefix): bool
    {
        return strcasecmp($path, $prefix) === 0 || stripos($path, $prefix . '/') === 0;
    }

    // backend/.env is missing or invalid: answer 500 and log which setting is wrong.
    // The reason is only shown to requests from this machine (local setup).
    private static function configFailure(ConfigException $e): void
    {
        Logger::configure('info', BACKEND_ROOT . '/storage/logs', PHP_SAPI === 'cli-server');
        Logger::fatal($e->getMessage());

        $local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
        $payload = ['success' => false, 'statusCode' => 500, 'message' => Messages::SERVER_ERROR, 'errors' => []];
        if ($local) $payload['details'] = ['config' => $e->getMessage()];
        Response::json(HttpStatus::INTERNAL_SERVER_ERROR, $payload)->send();
    }
}
