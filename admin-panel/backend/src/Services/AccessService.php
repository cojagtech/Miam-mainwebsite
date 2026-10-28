<?php
// Access Requests: the super admin approves new sign-ups as admins and revokes access.
// The super admin's own role is never changed here (see bin/super-admin.php).

declare(strict_types=1);

namespace Miam\Services;

use Miam\Constants\Auth;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Constants\Roles;
use Miam\Http\ApiError;
use Miam\Repositories\AdminsRepository;
use Miam\Repositories\AuditLogRepository;

final class AccessService
{
    public static function listAccounts(?string $role): array
    {
        return [
            'accounts' => AdminsRepository::list($role),
            'pendingCount' => AdminsRepository::countByRole(Roles::UNAUTHORIZED),
        ];
    }

    public static function pendingCount(): int
    {
        return AdminsRepository::countByRole(Roles::UNAUTHORIZED);
    }

    // $superAdmin is $req->admin; $ctx is ['ip' => …, 'requestId' => …] for the audit log.
    public static function updateRole(string $accountId, string $role, array $superAdmin, array $ctx): array
    {
        if ($accountId === $superAdmin['id']) {
            throw new ApiError(HttpStatus::BAD_REQUEST, Messages::CANNOT_CHANGE_SUPER_ADMIN);
        }

        $result = AdminsRepository::updateRole($accountId, $role, $superAdmin['id']);
        if (!$result) {
            throw AdminsRepository::findById($accountId)
                ? new ApiError(HttpStatus::BAD_REQUEST, Messages::CANNOT_CHANGE_SUPER_ADMIN)
                : new ApiError(HttpStatus::NOT_FOUND, Messages::ACCOUNT_NOT_FOUND);
        }

        AuditLogRepository::create([
            'action' => Auth::AUDIT_ROLE_CHANGE,
            'admin' => $superAdmin,
            'details' => [
                'accountId' => $accountId,
                'accountEmail' => $result['admin']['email'],
                'from' => $result['previousRole'],
                'to' => $result['admin']['role'],
            ],
        ] + $ctx);

        return $result['admin'];
    }
}
