<?php
// miam_admins — emails arrive already lower-cased by the validator.

declare(strict_types=1);

namespace Miam\Repositories;

use Miam\Constants\Roles;
use Miam\Providers\Database;
use Miam\Support\Time;
use Miam\Support\Uuid;

final class AdminsRepository
{
    private const COLUMNS = 'id, name, email, role, created_at, last_login_at, role_updated_at';

    /** @return array{id: string, name: string, email: string, role: string, createdAt: ?string, lastLoginAt: ?string, roleUpdatedAt: ?string}|null */
    private static function toAdmin(?array $row): ?array
    {
        if (!$row) return null;
        return [
            'id' => $row['id'],
            'name' => $row['name'],
            'email' => $row['email'],
            'role' => $row['role'],
            'createdAt' => Time::iso($row['created_at']),
            'lastLoginAt' => Time::iso($row['last_login_at']),
            'roleUpdatedAt' => Time::iso($row['role_updated_at']),
        ];
    }

    public static function findByEmail(string $email): ?array
    {
        return self::toAdmin(Database::one('SELECT ' . self::COLUMNS . ' FROM miam_admins WHERE email = ?', [$email]));
    }

    public static function findById(string $id): ?array
    {
        return self::toAdmin(Database::one('SELECT ' . self::COLUMNS . ' FROM miam_admins WHERE id = ?', [$id]));
    }

    // New accounts get the table default role (unauthorized). Returns null if the email is
    // already taken — the unique key decides, so two simultaneous sign-ups can't both win.
    public static function create(string $name, string $email): ?array
    {
        $id = Uuid::v4();
        try {
            Database::run('INSERT INTO miam_admins (id, name, email) VALUES (?, ?, ?)', [$id, $name, $email]);
        } catch (\PDOException $e) {
            if (($e->errorInfo[1] ?? null) === 1062) return null; // duplicate email
            throw $e;
        }
        return self::findById($id);
    }

    // Returns the updated admin, or null if no account has this email.
    public static function recordLogin(string $email): ?array
    {
        Database::run('UPDATE miam_admins SET last_login_at = CURRENT_TIMESTAMP(3) WHERE email = ?', [$email]);
        return self::findByEmail($email);
    }

    // Everyone except the super admin, newest first; optionally only one role.
    public static function list(?string $role = null): array
    {
        $rows = Database::all(
            'SELECT ' . self::COLUMNS . ' FROM miam_admins
             WHERE role <> ? AND (? IS NULL OR role = ?)
             ORDER BY created_at DESC',
            [Roles::SUPER_ADMIN, $role, $role],
        );
        return array_map(self::toAdmin(...), $rows);
    }

    public static function countByRole(string $role): int
    {
        return (int) Database::one('SELECT COUNT(*) AS n FROM miam_admins WHERE role = ?', [$role])['n'];
    }

    // Changes the role of anyone except the super admin. Returns ['previousRole', 'admin'], or
    // null if the account doesn't exist or is the super admin.
    public static function updateRole(string $id, string $role, string $changedById): ?array
    {
        return Database::transaction(static function () use ($id, $role, $changedById): ?array {
            $old = Database::one('SELECT role FROM miam_admins WHERE id = ? AND role <> ? FOR UPDATE', [$id, Roles::SUPER_ADMIN]);
            if (!$old) return null;
            Database::run(
                'UPDATE miam_admins SET role = ?, role_updated_at = CURRENT_TIMESTAMP(3), role_updated_by = ? WHERE id = ?',
                [$role, $changedById, $id],
            );
            return ['previousRole' => $old['role'], 'admin' => self::findById($id)];
        });
    }

    // Makes $email the only super admin; the previous one (if any) becomes an admin.
    // Returns the new super admin, or null if no account has this email.
    public static function setSuperAdmin(string $email): ?array
    {
        return Database::transaction(static function () use ($email): ?array {
            $target = Database::one('SELECT id FROM miam_admins WHERE email = ? FOR UPDATE', [$email]);
            if (!$target) return null;
            Database::run(
                'UPDATE miam_admins SET role = ?, role_updated_at = CURRENT_TIMESTAMP(3) WHERE role = ? AND id <> ?',
                [Roles::ADMIN, Roles::SUPER_ADMIN, $target['id']],
            );
            Database::run(
                'UPDATE miam_admins SET role = ?, role_updated_at = CURRENT_TIMESTAMP(3), role_updated_by = NULL WHERE id = ?',
                [Roles::SUPER_ADMIN, $target['id']],
            );
            return self::findById($target['id']);
        });
    }
}
