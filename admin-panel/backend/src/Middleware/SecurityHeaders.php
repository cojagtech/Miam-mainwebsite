<?php
// The headers helmet set in the Node version (its defaults merged with our CSP). Applied to
// the admin UI and the API; not to the public site preview, which needs its own scripts.

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Config;
use Miam\Http\Response;

final class SecurityHeaders
{
    public static function apply(Response $res): Response
    {
        $config = Config::get();
        $site = $config->siteUrl ? ' ' . self::origin($config->siteUrl) : '';

        $csp = [
            "default-src 'self'",
            "base-uri 'self'",
            "font-src 'self' https://fonts.gstatic.com",
            "form-action 'self'",
            "frame-ancestors 'self'",
            "img-src 'self' data:$site",
            "object-src 'none'",
            "script-src 'self'",
            "script-src-attr 'none'",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "frame-src 'self'$site",
            "connect-src 'self'",
        ];
        // Local development runs over plain http; only force https in production.
        if ($config->isProd) $csp[] = 'upgrade-insecure-requests';

        $res->header('Content-Security-Policy', implode(';', $csp))
            ->header('Cross-Origin-Opener-Policy', 'same-origin')
            ->header('Cross-Origin-Resource-Policy', 'same-origin')
            ->header('Origin-Agent-Cluster', '?1')
            ->header('Referrer-Policy', 'no-referrer')
            ->header('X-Content-Type-Options', 'nosniff')
            ->header('X-DNS-Prefetch-Control', 'off')
            ->header('X-Download-Options', 'noopen')
            ->header('X-Frame-Options', 'SAMEORIGIN')
            ->header('X-Permitted-Cross-Domain-Policies', 'none')
            ->header('X-XSS-Protection', '0');
        if ($config->isProd) $res->header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        return $res;
    }

    private static function origin(string $url): string
    {
        $parts = parse_url($url);
        $port = isset($parts['port']) ? ':' . $parts['port'] : '';
        return strtolower($parts['scheme'] . '://' . $parts['host']) . $port;
    }
}
