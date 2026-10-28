# Mïam Admin — PHP backend

The API and server for the admin panel: email-code login, roles and Access Requests, and editing the website's `[data-cms]` content with version history. PHP 8.2+, MySQL 5.7+ / MariaDB 10.4+, no Composer, no build step. Same API as the Node version in `../backend-node/` (kept for reference), so the admin UI in `../frontend/` works unchanged.

Design and decisions: `../implementation.md` (§2 for how editing works) and `../backend-php-plan.md`. **Hosting on cPanel, step by step: [`CPANEL-HOSTING.md`](CPANEL-HOSTING.md).**

## Run locally

1. XAMPP: start **MySQL**. Create the database once:
   `C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE miam_admin CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"`
2. `copy .env.example .env` and set `JWT_SECRET` (`php -r "echo bin2hex(random_bytes(48));"`).
3. `C:\xampp\php\php.exe bin\migrate.php`
4. Double-click `start-dev.bat` → http://localhost:5000/admin/ (the site preview is at http://localhost:5000/frontend/pages/index/index.html). Login codes appear in that window.
5. After the first sign-up: `C:\xampp\php\php.exe bin\super-admin.php you@example.com`

Code changes apply on the next request; there's nothing to restart.

## Commands

| Command | What it does |
|---|---|
| `php bin/migrate.php` | Applies pending files from `../database/migrations-mysql/` |
| `php bin/migrate.php --status` | PHP / MySQL versions and each migration's state |
| `php bin/super-admin.php <email>` | Makes an existing account the one super admin (the previous one becomes an admin) |
| `php bin/cleanup.php` | Expired codes and rate-limit counters, old audit entries, extra history versions, old logs (hourly cron on the server) |

## Layout

```
public/index.php     front controller (cPanel: loaded by deploy/cpanel-admin-web/index.php)
dev-router.php       for php -S (start-dev.bat)
src/Kernel.php       request flow: site preview → security headers → /admin UI · /api/v1 (CORS → rate limit → origin check → routes)
src/Routes.php       every endpoint
src/Controllers/     one per area: Health, Auth, Access, Pages, Content
src/Services/        business rules (no HTTP): Auth, Otp, Token, Access, Page, Content, Migration, Cleanup
src/Repositories/    the only files with SQL
src/Providers/       Database (PDO), Mail (PHPMailer), SiteFs, FileLock, HtmlContent, Sanitizer, Html/HtmlParser
src/Middleware/      Cors, OriginCheck, RateLimit, Authenticate, Authorize, Validate, SecurityHeaders
src/Validation/      request schemas (a small Joi-like Schema) and field-value checks
registry/pages.json  sidebar tree + page → section → file (the allow-list of editable files)
lib/PHPMailer/       vendored, see lib/README.md
storage/             logs/ (JSON lines, one file per day) and locks/ — not in git, not uploaded
tests/compare/       Node-vs-PHP checks for the content engine (development only)
```

## Content engine checks

The content engine (`Providers/Html/HtmlParser.php` + `Providers/HtmlContent.php`) must read and patch files exactly like the Node version, which used parse5. Two checks compare them; run both after changing the parser, the sanitizer or the site's component files. They need Node and `../backend-node/node_modules`.

```bash
node tests/compare/compare.mjs        # every registry file: fields, checksums, edits, sanitizer
node tests/compare/fuzz.mjs 5000 1    # 5000 random malformed fragments (count, seed)
```

Last run (2026-10-24): 194 files / 1,417 fields identical, apart from the intended `id` / `data-*` difference in 3 rich-text fields; 18,000 random fragments identical.
