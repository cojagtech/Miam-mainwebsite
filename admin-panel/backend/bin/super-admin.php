<?php
// php bin/super-admin.php <email>
//
// Makes an existing account (it must have signed up first) the one super admin.
// A previous super admin, if any, becomes a normal admin.

declare(strict_types=1);

if (PHP_SAPI !== 'cli') exit(1);

require __DIR__ . '/../src/bootstrap.php';

use Miam\Repositories\AdminsRepository;

$email = strtolower(trim($argv[1] ?? ''));

if ($email === '') {
    fwrite(STDERR, "Usage: php bin/super-admin.php <email>\n");
    exit(1);
}

try {
    $admin = AdminsRepository::setSuperAdmin($email);
} catch (Throwable $e) {
    fwrite(STDERR, "Failed: {$e->getMessage()}\n");
    exit(1);
}

if (!$admin) {
    fwrite(STDERR, "No account for $email. Sign up in the admin panel first, then run this again.\n");
    exit(1);
}
echo "{$admin['name']} <{$admin['email']}> is now the super admin.\n";
