# PHP Backend — Rewrite Plan

**Why:** the production host (cPanel, `/home3/surja8og`) has no Node.js, and its firewall blocks outgoing ports 5432 and 6543, so it can't reach Supabase either. It does have PHP 8.3 with `pdo_mysql`, cPanel MySQL, and outgoing SMTP on 587 (checked 2026-10-24).

**Decision:** rewrite the admin backend in PHP with cPanel's MySQL. The Node version stays in `admin-panel/backend-node/` untouched, as the reference implementation and for the comparison tests below.

**Status (2026-10-24):** steps 1–9 done; step 10 (deploy on cPanel) follows `server-setup.md`.

---

## 1. Goals and non-goals

**Goals**
- Same API as the Node backend (`/api/v1/...`, same JSON), so `admin-panel/frontend/` works **without changes**.
- Same behaviour: email-code login, roles and Access Requests, sessions (30 min idle / 12 h max), content save with checksum, history and restore, audit log.
- Same safety on save: only the changed bytes are rewritten; the file is re-read after patching and nothing is written if any untouched field changed.
- No Composer and no build step: upload the folder and it runs. Works on PHP 8.2 (XAMPP) and 8.3 (server).
- Code and secrets outside the public web folder.

**Not in scope (same as now)**
- Image upload (Phase 5 of `implementation.md`), live preview, dashboard: later, on the PHP backend.
- Moving existing Supabase data. Admins sign up again; history starts empty (nothing is live yet).

---

## 2. Hosting layout

```
/home3/surja8og/
├── miamcharitabletrust.com/             website (unchanged; SITE_ROOT = …/frontend)
├── admin.miamcharitabletrust.com/       subdomain web folder: only 2 small files
│   ├── .htaccess                        send every request to index.php
│   └── index.php                        one line: require the real entry point
└── miam-admin/                          private, not reachable from the web
    ├── backend/                         ← the new PHP backend
    ├── frontend/                        admin UI (served at /admin/ by the backend)
    └── database/
```

The admin web folder holds only a stub, so `.env`, code, logs and locks can never be downloaded. URLs stay the same as today: `https://admin.miamcharitabletrust.com/admin/` (UI) and `/api/v1/...` (API), so the frontend's `config.js` needs no change.

---

## 3. Backend folder structure

Mirrors the Node layering (routes → controllers → services → repositories/providers), so the two versions read alike.

```
backend/
├── public/
│   ├── index.php              front controller: bootstrap, security headers, route, errors
│   └── .htaccess              rewrite to index.php (for local Apache / XAMPP)
├── bin/
│   ├── migrate.php            php bin/migrate.php [--status]
│   ├── super-admin.php        php bin/super-admin.php <email>
│   └── cleanup.php            hourly cron: expired codes, old audit entries, history beyond BACKUP_KEEP
├── dev-router.php             for `php -S localhost:5000 dev-router.php` (local dev without Apache)
├── src/
│   ├── bootstrap.php          autoloader, config, error handler
│   ├── Config.php             reads .env, validates, production checks (same rules as env.js)
│   ├── Http/                  Request, Response (ApiResponse / ApiError format), Router
│   ├── Middleware/            RequestId, Cors, OriginCheck, RateLimit, Authenticate, Authorize
│   ├── Controllers/           Health, Auth, Access, Pages, Content
│   ├── Services/              Auth, Otp, Token, Access, Page, Content, Migration
│   ├── Repositories/          Admins, OtpCodes, AuditLog, ContentBackups, Migrations, RateLimits  (the only files with SQL)
│   ├── Providers/             Database (PDO), Mail (SMTP), SiteFs, FileLock, HtmlContent, Sanitizer
│   ├── Validation/            small validator for request bodies (replaces Joi)
│   └── Support/               Logger (JSON lines), Hash, SiteUrl
├── registry/pages.json        converted from pages.registry.js
├── lib/PHPMailer/             vendored PHPMailer (3 files, pinned version) for SMTP
├── storage/                   locks/, logs/ (git-ignored contents)
├── .env.example
└── .gitignore
```

---

## 4. Database (MySQL / MariaDB)

New migrations in `database/migrations-mysql/`. The Postgres files in `database/migrations/` stay for the Node version.

**Target versions:** the server runs **MySQL 5.7.23** (Percona); XAMPP runs **MariaDB 10.4**. SQL uses only what both support:
- no window functions or CTEs: history trimming is a per-file "keep newest N ids" query; role changes use a short transaction (`SELECT … FOR UPDATE`, then `UPDATE`)
- `CHECK` constraints are ignored by 5.7, so allowed values are checked in PHP and the role is an `ENUM`
- no expression defaults: UUIDs are generated in PHP
- JSON stored as `LONGTEXT` (MySQL's `JSON` type and MariaDB's alias behave differently)
- generated columns are `STORED` (indexable on both)
- `utf8mb4` / `utf8mb4_unicode_ci`, InnoDB; indexed text columns kept under the 3072-byte index limit

| Table | Notes vs Postgres |
|---|---|
| `admins` | `id CHAR(36)` UUID generated in PHP. **One super admin** enforced with a stored generated column (`IF(role='super_admin',1,NULL)`) plus a unique index, since MySQL has no partial indexes |
| `otp_codes` | PK (`purpose`, `email`), `code_hash` as `BINARY(32)`. The upsert-with-cooldown becomes `INSERT … ON DUPLICATE KEY UPDATE` with conditional `IF()`s; consume runs in a transaction (`SELECT … FOR UPDATE` then `DELETE`), so a code still can't be used twice |
| `audit_log` | `details` as JSON (LONGTEXT with a JSON check on MariaDB) |
| `content_backups` | `content MEDIUMTEXT` (up to 16 MB per version; component files are 2–15 KB) |
| `rate_limits` | **new**: per-IP counters for the OTP and general limits (Node kept these in memory; PHP has no long-running process) |
| `schema_migrations` | same checksum rule: an edited, already-applied migration stops the app |

Tables use a `miam_` prefix, since cPanel databases have one schema per database (cPanel names the database itself `surja8og_…`).

---

## 5. How each part maps from Node

| Node | PHP | Notes |
|---|---|---|
| Express routes + middlewares | `Router` + middleware classes | Same order: request id → security headers → CORS → rate limit → origin check → route |
| helmet CSP | headers sent from `index.php` | Same CSP, with `img-src` / `frame-src` adding `SITE_URL`'s origin |
| Joi validators | `Validation\Validator` | Same rules and the same error format: `[{ path, message }]` with 422 |
| `jsonwebtoken` HS256 | `Services\Token` (~40 lines, `hash_hmac`) | Same claims (`sub`, `email`, `authTime`, `iss`, `aud`), idle renewal on every request, 12 h cap |
| httpOnly cookie | `setcookie()` | `miam_admin`, `HttpOnly`, `SameSite=Strict`, `Path=/api`, `Secure` in production, browser-session lifetime |
| nodemailer | vendored PHPMailer | Same `MAIL_TRANSPORT=smtp|console`; `console` writes the code to the log |
| `pg` pool | PDO MySQL | Prepared statements, exceptions mode, utf8mb4 |
| in-memory per-file lock | `flock()` on `storage/locks/<sha1>.lock` | **Better:** works across PHP processes, so the "one process only" limit disappears |
| parse5 + byte-range patch | `HtmlContent` with its own tag scanner | See §6 |
| custom sanitizer on parse5 | `Sanitizer` on PHP's DOM parser | Same allow-list, **plus** keeps `id` and `data-*` on tags already in the field (fixes the donation amount / progress bar bug) |
| hourly `setInterval` job | `bin/cleanup.php` via cPanel **Cron Jobs**, plus a light run on login | |
| pino logs | JSON lines in `storage/logs/app-YYYY-MM-DD.log` | Never logs codes, tokens or bodies |
| `/frontend` static (dev only) | `dev-router.php` serves the site when `SITE_URL` is empty | Same preview behaviour locally |

---

## 6. The content engine (the risky part) and how it's proven

PHP's built-in HTML parser can't report where each tag sits in the file, and re-saving through it reformats the whole file (the approach `implementation.md` §2 rejected). So `HtmlContent` gets a small **tag scanner** written for HTML fragments like ours:
- walks the file once, tracking start tags, end tags, void elements (`img`, `br`, `input`…), comments, and raw-text elements (`script`, `style`) whose content is skipped
- handles HTML's implied end tags that occur in our files (`p`, `li`, `option`…)
- records, for each `[data-cms]` element, the exact offsets of its start tag, attributes, inner content and end tag
- then applies the same rules as Node: type detection (text / richtext / image / bgimage), wrappers around other fields skipped, entities decoded for text fields, whitespace kept around new content, edits applied from the end of the file backwards

**Proof before it touches the live site:** a comparison script runs the Node engine (`backend-node`) and the PHP engine over **all 194 registry files** and requires:
1. identical field lists: same keys, types, labels, values and limits, for all 1,417 fields
2. identical checksums (etags)
3. for every field, the same patched output for a test edit from both engines
4. no change anywhere in the file when every field is saved with its current value

Any difference fails the check and is fixed before moving on. On top of that, the PHP save keeps the runtime safety net: re-read after patching, refuse to write (422) if the structure or any untouched field changed.

---

## 7. Configuration (`backend/.env`)

Same keys as Node, except the database:

```ini
APP_ENV=production             # development | production (replaces NODE_ENV)
SITE_ROOT=/home3/surja8og/miamcharitabletrust.com/frontend
SITE_URL=https://miamcharitabletrust.com
CORS_ORIGIN=https://admin.miamcharitabletrust.com

DB_HOST=localhost
DB_NAME=surja8og_miamadmin
DB_USER=surja8og_miamadmin
DB_PASS=…

JWT_SECRET=…                   # new value for production
SIGNUP_ALLOWED_EMAILS=…
MAIL_TRANSPORT=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=…
SMTP_PASS=…
MAIL_FROM="Mïam Admin"
# optional, same defaults: SESSION_IDLE_MINUTES 30, SESSION_MAX_HOURS 12, BACKUP_KEEP 10,
# AUDIT_RETENTION_DAYS 15, OTP_* limits
```

Production refuses to start (500 with a clear log line) if `MAIL_TRANSPORT` isn't `smtp`, if sign-up is `*`, or if `JWT_SECRET` is the example value.

---

## 8. Work order

| # | Step | Done when |
|---|---|---|
| 1 | ✅ Skeleton: front controller, router, config, errors, logger, `/health` | `GET /api/v1/health` returns `ok` locally |
| 2 | ✅ MySQL migrations + `bin/migrate.php` | Tables created in XAMPP MariaDB; `--status` all applied |
| 3 | ✅ Auth: OTP sign-up/login, cookie, `/auth/me`, logout, rate limits, audit | Login works from the unchanged admin UI with `MAIL_TRANSPORT=console` |
| 4 | ✅ Access Requests + `bin/super-admin.php` | Approve / revoke works; super admin can't be changed from the UI |
| 5 | ✅ Registry JSON + `/pages` endpoints (fix the 3 case-wrong paths and the duplicate section while converting) | Sidebar and page views load |
| 6 | ✅ Content engine + comparison script (§6) | All four comparison checks pass on 194 files |
| 7 | ✅ Content endpoints: get, save, history, restore; `bin/cleanup.php` | Edit → website changes → restore works locally |
| 8 | ✅ Local rehearsal in XAMPP with the production layout (as in `xampp-test.md`) | Full manual check list passes |
| 9 | ✅ Docs: `implementation.md`, `server-setup.md` (cPanel section), `xampp-test.md`, `database/README.md` | Docs describe the PHP backend |
| 10 | Deploy to cPanel, step by step | Live check list passes on `admin.miamcharitabletrust.com` |

---

## 9. Risks

| Risk | Mitigation |
|---|---|
| Tag scanner misreads an unusual piece of HTML | The §6 comparison against parse5 on every registry file; the save-time safety net refuses bad patches |
| Host PHP settings differ from XAMPP | Set PHP 8.3 for the admin subdomain in MultiPHP Manager; `/health` (public) reports missing extensions by name only; `bin/migrate.php --status` prints the PHP and MySQL versions |
| Gmail sender limits / app password | Already working from the server's network (port 587 open); a cPanel mailbox can be used instead |
| History and accounts don't carry over from Supabase | Accepted: not live yet; admins sign up again |
| Two backends to maintain | `backend-node` is frozen as reference; new features go into PHP only |

---

## 10. Results (2026-10-24)

- **Content engine:** identical to the Node engine on all 194 registry files / 1,417 fields (fields, checksums, single-field edits, all-fields edits, unchanged detection, sanitizer) and on 18,000 random malformed fragments. Intended difference: `id` / `data-*` kept in 3 rich-text fields (pending-fixes H1).
- **API:** end-to-end suites (login 40 checks; Access Requests, pages, content save / history / restore 50 checks) pass on the dev server and through Apache in the production layout (`xampp-test.md`).
- **Found and fixed on the way:** pending-fixes H1–H3 (sanitizer dropping `id`/`data-*`, registry path case, a stray quote that made the Node engine corrupt an `<img>`).
- **Changed from the plan:** `/health` reports missing extensions by name only (versions via `bin/migrate.php --status`); the cleanup also runs at most hourly after a login when no cron job exists, and deletes logs older than 30 days; `deploy/package-admin.ps1` builds the upload zip (with `/` paths, so it extracts correctly on Linux).
