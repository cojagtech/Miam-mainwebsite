<?php
// Second line of CSRF defence next to the SameSite=Strict cookie: a browser request that
// changes data must come from this server or from an allowed admin frontend origin.

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Http\Request;
use Miam\Http\Response;

final class OriginCheck
{
    public function __invoke(Request $req, callable $next): Response
    {
        if ($req->isSafeMethod()) return $next($req);

        $origin = $req->header('origin');
        if ($origin === null) return $next($req); // non-browser client; it can't carry the victim's cookie anyway

        $self = $req->protocol . '://' . $req->host();
        if ($origin === $self || Cors::isAllowedOrigin($origin)) return $next($req);

        throw new ApiError(HttpStatus::FORBIDDEN, Messages::ORIGIN_NOT_ALLOWED);
    }
}
