<?php
// Authenticate: requires a valid session of an admin or the super admin; sets $req->admin.
// An account whose access was revoked (role back to unauthorized) is logged out here.
// Every successful request renews the session cookie, so it only expires when idle.
//
// Authenticate::optional(): sets $req->admin when there is a valid session, but never rejects
// (used by logout).

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Constants\ErrorCodes;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Constants\Roles;
use Miam\Http\ApiError;
use Miam\Http\ErrorHandler;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Repositories\AdminsRepository;
use Miam\Services\TokenService;
use Miam\Support\SessionCookie;

final class Authenticate
{
    private function __construct(private readonly bool $required)
    {
    }

    public static function required(): self { return new self(true); }
    public static function optional(): self { return new self(false); }

    // Resolves the session cookie to [admin, payload, reason]. The admin must still exist, so
    // deleting someone's row ends their session on their next request.
    private static function session(Request $req): array
    {
        $token = SessionCookie::read($req);
        if (!$token) return [null, null, Messages::AUTH_REQUIRED];
        $payload = TokenService::verify($token);
        if (!$payload) return [null, null, Messages::SESSION_EXPIRED];
        $admin = AdminsRepository::findById($payload['sub']);
        return [$admin, $payload, $admin ? null : Messages::AUTH_REQUIRED];
    }

    public function __invoke(Request $req, callable $next): Response
    {
        [$admin, $payload, $reason] = self::session($req);

        if (!$this->required) {
            $req->admin = $admin;
            return $next($req);
        }

        // Rejections clear the cookie (returned, not thrown, so the cookie header survives).
        if (!$admin) {
            $error = new ApiError(HttpStatus::UNAUTHORIZED, $reason, [], ['code' => ErrorCodes::SESSION_ENDED]);
            return SessionCookie::clear(ErrorHandler::respond($error, $req));
        }
        if (!in_array($admin['role'], Roles::STAFF, true)) {
            $error = new ApiError(HttpStatus::UNAUTHORIZED, Messages::ACCESS_PENDING, [], ['code' => ErrorCodes::ACCESS_PENDING]);
            return SessionCookie::clear(ErrorHandler::respond($error, $req));
        }

        $req->admin = $admin;
        // Renewed before the handler runs in Node, so even an error response carries it.
        try {
            $res = $next($req);
        } catch (\Throwable $e) {
            $res = ErrorHandler::respond($e, $req);
        }
        return SessionCookie::set($res, TokenService::sign($admin, $payload['authTime']));
    }
}
