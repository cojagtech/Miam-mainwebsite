<?php
// Request schemas for /access — same rules and messages as backend-node/src/validators/access.validator.js.

declare(strict_types=1);

namespace Miam\Validation;

use Miam\Constants\Roles;

final class AccessRules
{
    private static function role(): Schema
    {
        return Schema::string()->valid(Roles::ASSIGNABLE);
    }

    public static function listAccounts(): array
    {
        return ['query' => Schema::object(['role' => self::role()])];
    }

    public static function updateRole(): array
    {
        return [
            'params' => Schema::object([
                'id' => Schema::string()->guid(4)->required()->messages(['string.guid' => 'Invalid account id']),
            ]),
            'body' => Schema::object([
                'role' => self::role()->required()->messages(['any.only' => 'Role must be one of: ' . implode(', ', Roles::ASSIGNABLE)]),
            ]),
        ];
    }
}
