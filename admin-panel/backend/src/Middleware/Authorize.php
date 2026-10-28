<?php
// Authorize::roles(Roles::SUPER_ADMIN) — use after Authenticate, which loads the current role
// from the database on every request, so a role change takes effect immediately.

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Http\Request;
use Miam\Http\Response;

final class Authorize
{
    /** @param list<string> $roles */
    private function __construct(private readonly array $roles)
    {
    }

    public static function roles(string ...$roles): self
    {
        return new self($roles);
    }

    public function __invoke(Request $req, callable $next): Response
    {
        if (!$req->admin || !in_array($req->admin['role'], $this->roles, true)) {
            throw new ApiError(HttpStatus::FORBIDDEN, Messages::FORBIDDEN);
        }
        return $next($req);
    }
}
