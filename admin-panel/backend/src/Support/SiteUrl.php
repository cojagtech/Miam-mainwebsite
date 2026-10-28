<?php

declare(strict_types=1);

namespace Miam\Support;

use Miam\Config;
use Miam\Http\Request;

final class SiteUrl
{
    // Base address the site's own paths (/frontend/...) are relative to. With SITE_URL set that's
    // the live site; otherwise this server serves the site itself (local development).
    public static function base(Request $req): string
    {
        return rtrim(Config::get()->siteUrl ?? "{$req->protocol}://{$req->host()}", '/');
    }

    // Public website's home page.
    public static function home(Request $req): string
    {
        return Config::get()->siteUrl ?? self::base($req) . '/frontend/pages/index/index.html';
    }
}
