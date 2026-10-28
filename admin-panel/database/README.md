# Mïam Admin — Database

The admin panel stores its own data in **MySQL** (the cPanel account's MySQL 5.7; MariaDB 10.4 in XAMPP for local work): admin accounts, pending login codes, the audit log, the version history of edited site files and rate-limit counters. The website's content itself stays in the site's HTML files.

Everything that defines the database lives in this folder, so it can be rebuilt from scratch in any MySQL 5.7+ / MariaDB 10.4+ database.

```
database/
├── README.md
├── migrations-mysql/          ← used by the PHP backend (admin-panel/backend)
│   └── 0001_init.sql          ← all tables
└── migrations/                ← Postgres / Supabase, for the Node version (backend-node) only
```

The backend connects with the `DB_*` settings in `admin-panel/backend/.env`.

---

## 1. Schema

Tables are prefixed `miam_` (a cPanel database has no separate schemas). All InnoDB, `utf8mb4`, times stored in UTC as `DATETIME(3)`.

| Table | Purpose | Key columns |
|---|---|---|
| `miam_admins` | Everyone who signed up | `id` (UUID), `name`, `email` (unique, lower-case), `role` (`super_admin` / `admin` / `unauthorized`, default `unauthorized`), `super_admin_flag` (generated; unique → **at most one super admin**), `created_at`, `last_login_at`, `role_updated_at`, `role_updated_by` → admins |
| `miam_otp_codes` | Pending email codes, hashed (HMAC-SHA256) | PK (`purpose`, `email`), `code_hash`, `meta` (JSON), `attempts`, `sent_at`, `expires_at` |
| `miam_audit_log` | Who did what; entries older than `AUDIT_RETENTION_DAYS` (15) are deleted by the cleanup | `id`, `created_at`, `admin_id` → admins, `admin_email`, `action`, `ip`, `request_id`, `details` (JSON) |
| `miam_content_backups` | Version history: one row per save or restore, with the **whole file as it was before**; the newest `BACKUP_KEEP` (10) per file are kept | `id`, `file_path`, `content`, `action` (`update`/`restore`), `restored_from`, `page_id`, `section_id`, `changed_keys` (JSON), `sha256_before/after`, `admin_id`, `admin_email` |
| `miam_rate_limits` | Per-IP request counters (15-minute windows) | `rl_key`, `hits`, `reset_at` |
| `miam_schema_migrations` | Which migration files have been applied | `version`, `checksum`, `applied_at` |

```
miam_admins 1 ──── * miam_audit_log        (admin_id, set null if the admin is deleted)
miam_admins 1 ──── * miam_content_backups  (admin_id, set null if the admin is deleted)
```

JSON columns are `TEXT` holding JSON, because MySQL's `JSON` type and MariaDB's alias behave differently.

---

## 2. Setting up a database

**On cPanel** (full steps in `../server-setup.md` §2): MySQL Databases → create database and user (both get the `surja8og_` prefix) → add the user to the database with all privileges → put the names and password in `backend/.env` (`DB_NAME`, `DB_USER`, `DB_PASS`; `DB_HOST=localhost`).

**Locally (XAMPP)**:
```
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE miam_admin CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
```
(`DB_USER=root`, empty `DB_PASS`.)

Then, from `admin-panel/backend`:

```bash
php bin/migrate.php            # creates the tables
php bin/migrate.php --status   # every migration should say "applied"; also prints PHP and MySQL versions
```

After the first person signs up, make them the super admin: `php bin/super-admin.php their@email.com`.

The API refuses to work against a database with pending or edited migrations (503); `/api/v1/health` shows `schema: pending` / `changed`.

---

## 3. Changing the schema

- **Never edit a migration that has already been applied** anywhere. The runner stores a checksum of each file and stops if an applied file changed.
- Add a new file instead: `migrations-mysql/0002_short_description.sql`, `0003_…`, keeping the 4-digit prefix and the order.
- **MySQL commits every `CREATE` / `ALTER` immediately**, so a migration can't be rolled back half-way. The runner applies a file statement by statement and records it only when all succeeded; on failure it names the statement. Write statements so they can be re-run (`CREATE TABLE IF NOT EXISTS`, check before `ALTER`), then fix and run again.
- Stay within MySQL 5.7: no window functions, no CTEs (`WITH`), no expression defaults; `CHECK` is ignored, so validate in PHP.
- Commit the new file, then run `php bin/migrate.php` on every database that should get it.

---

## 4. Backups and moving the database

- **Backups:** the cPanel account backup includes MySQL databases. Manual copy: cPanel → phpMyAdmin → select the database → *Export* → Quick / SQL.
- **Moving to another server or account:** export with phpMyAdmin (or `mysqldump --single-transaction surja8og_miamadmin > miam_admin.sql`), create the new database and user, import the file, update `DB_*` in `.env`. The data belongs to the hosting account, so there is no separate service to hand over.
- `JWT_SECRET` isn't stored in the database: keep it and existing logins stay valid; change it and everyone logs in again.

---

## 5. The Node version's database (archived)

The Node backend (`backend-node/`) used Supabase (Postgres) with the files in `migrations/`. Its project sits on a personal Supabase account; it isn't used by the PHP backend and nothing needs to be copied from it (nothing is live). If it's no longer needed, pause or delete that Supabase project.
