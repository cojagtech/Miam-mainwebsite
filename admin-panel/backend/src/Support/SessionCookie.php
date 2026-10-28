<?php
// The login cookie. No Expires / Max-Age: a browser-session cookie, deleted when the browser is
// closed. The token inside expires on its own after SESSION_IDLE_MINUTES without renewal.

declare(strict_types=1);

namespace Miam\Support;

use Miam\Config;
use Miam\Http\Request;
use Miam\Http\Response;

final class SessionCookie
{
    private static function options(array $extra = []): array
    {
        $c = Config::get()->cookie;
        return $extra + ['path' => $c['path'], 'secure' => $c['secure'], 'httponly' => true, 'samesite' => 'Strict'];
    }

    public static function read(Request $req): ?string
    {
        return $req->cookie(Config::get()->cookie['name']);
    }

    public static function set(Response $res, string $token): Response
    {
        return $res->cookie(Config::get()->cookie['name'], $token, self::options());
    }

    public static function clear(Response $res): Response
    {
        return $res->cookie(Config::get()->cookie['name'], '', self::options(['expires' => 1]));
    }
}
