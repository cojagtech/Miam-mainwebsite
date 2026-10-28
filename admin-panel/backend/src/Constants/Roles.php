<?php

declare(strict_types=1);

namespace Miam\Constants;

final class Roles
{
    public const SUPER_ADMIN = 'super_admin';
    public const ADMIN = 'admin';
    public const UNAUTHORIZED = 'unauthorized';

    // Roles that may log in and use the admin panel.
    public const STAFF = [self::SUPER_ADMIN, self::ADMIN];

    // Roles the super admin can give through Access Requests (super_admin is set from the CLI).
    public const ASSIGNABLE = [self::ADMIN, self::UNAUTHORIZED];
}
