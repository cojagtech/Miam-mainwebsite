# Server Setup (cPanel, PHP backend)

> **The complete, click-by-click hosting guide is [`backend/CPANEL-HOSTING.md`](backend/CPANEL-HOSTING.md)** (every step, the full `.env` reference, troubleshooting and rollback). This page is the shorter overview.

How to put the admin panel on the production cPanel account. Covers the server items in `pending-fixes.md`: **C1** (point the backend at the website), **C4** (server setup) and **C5** (backups), plus the go-live values F1–F3.

**Why PHP:** this hosting account has no Node.js, and its firewall blocks outgoing database ports, so it can't reach Supabase (checked 2026-10-24). It does have PHP 8.3, MySQL 5.7 and outgoing SMTP. The backend was rewritten in PHP for that (`backend/`; the Node version is kept in `backend-node/` for reference). See `backend-php-plan.md`.

Rehearse everything locally first with `xampp-test.md`: it uses the same layout and the same stub files.

---

## 0. Layout

Account home: `/home3/surja8og`. The website keeps its existing folder. The admin code lives **outside** every web folder; the admin subdomain's web folder holds only a 2-file stub that loads it.

```
/home3/surja8og/
├── miamcharitabletrust.com/           ← website web folder        → https://miamcharitabletrust.com
│   ├── index.html
│   ├── .htaccess                      (§4: no caching of .html, no dotfiles)
│   └── frontend/                      ← SITE_ROOT: the admin edits files here
├── admin.miamcharitabletrust.com/     ← admin web folder          → https://admin.miamcharitabletrust.com
│   ├── .well-known/                   (AutoSSL; leave it)
│   ├── .htaccess                      ← from admin-panel/deploy/cpanel-admin-web/
│   └── index.php                      ← from admin-panel/deploy/cpanel-admin-web/
└── miam-admin/                        ← private: not reachable from the web
    ├── backend/                       (PHP code, .env, storage/ for logs and locks)
    ├── frontend/                      (admin UI, served by the backend at /admin/)
    └── database/                      (migrations-mysql/)
```

```
Browser ─HTTPS─▶ Apache ─┬─ miamcharitabletrust.com        → static files (website)
                         └─ admin.miamcharitabletrust.com  → index.php stub → miam-admin/backend
                                                                 │ edits files in
                                                                 ▼
                                             miamcharitabletrust.com/frontend   (SITE_ROOT)
                                             MySQL surja8og_…  (accounts, history, audit)
```

PHP runs as the cPanel user, which owns the website folder, so saves need no permission changes.

---

## 1. Before you start

| Check | Status / how |
|---|---|
| HTTPS (AutoSSL) for `miamcharitabletrust.com`, `www.`, `admin.` | ✅ done 2026-10-24 (SSL/TLS Status) |
| Admin subdomain exists, web folder `/home3/surja8og/admin.miamcharitabletrust.com` | ✅ |
| Outgoing SMTP to `smtp.gmail.com:587` | ✅ open (tested 2026-10-24) |
| PHP 8.2 or newer with `pdo_mysql`, `openssl`, `mbstring`, `dom` | ✅ PHP 8.3 (Terminal: `php -v; php -m`) |
| MySQL | ✅ 5.7.23 |
| Terminal (or SSH) in cPanel | ✅ |
| Emails allowed to sign up (`SIGNUP_ALLOWED_EMAILS`) | decide (F2): exact emails or `@domain` — `*` is refused in production |
| Sender for login codes (F1) | Gmail app password works; a mailbox on the client's domain is better |

---

## 2. Database (cPanel → MySQL Databases)

1. **Create New Database:** name `miamadmin` → cPanel makes it `surja8og_miamadmin`.
2. **Add New User:** name `miamadmin` (→ `surja8og_miamadmin`), generate a strong password, copy it.
3. **Add User To Database:** that user + that database → **ALL PRIVILEGES** → Make Changes.

Keep the password for §5. Nothing else is needed: the tables are created by the migration in §6.

---

## 3. Upload the admin code (C4)

On your PC, from the repo folder, build the upload package:

```powershell
powershell -ExecutionPolicy Bypass -File admin-panel\deploy\package-admin.ps1
```

It creates `admin-panel\miam-admin.zip` with `backend/`, `frontend/` and `database/`, and leaves out `backend/.env`, logs, lock files and tests.

In cPanel **File Manager**:
1. Create `/home3/surja8og/miam-admin/` (if it exists from the Node attempt, rename the old one to `miam-admin-node-old` first).
2. Upload the zip there → right-click → **Extract** → delete the zip.
3. Check: `/home3/surja8og/miam-admin/backend/public/index.php` exists.

## 4. The two web folders

**Admin subdomain** — `/home3/surja8og/admin.miamcharitabletrust.com/`:
1. Delete anything there except `.well-known` and `cgi-bin` (e.g. old copies of `admin-panel`, or a `.htaccess` that cPanel's Application Manager added).
2. Upload `admin-panel/deploy/cpanel-admin-web/index.php` and `.htaccess` into it. (File Manager → Settings → **Show Hidden Files** to see `.htaccess`.)

`index.php` loads `../miam-admin/backend/public/index.php`, so it works as long as `miam-admin` sits next to the subdomain folder, as in §0.

**Website** — `/home3/surja8og/miamcharitabletrust.com/`: upload the repo's `index.html` and `frontend/` if they aren't there yet (about 650 MB: zip + Extract, or FTP). Then create `.htaccess` there:

```apache
# Never serve dotfiles such as frontend/.env
<FilesMatch "^\.">
    Require all denied
</FilesMatch>

# Component HTML is edited through the admin: don't let browsers cache it
<FilesMatch "\.html$">
    Header set Cache-Control "no-cache"
</FilesMatch>
```

**PHP version:** cPanel → **MultiPHP Manager** → tick `admin.miamcharitabletrust.com` → PHP 8.3 → Apply.

## 5. Settings: `miam-admin/backend/.env` (C1, F1–F3)

File Manager → `/home3/surja8og/miam-admin/backend/` → **+ File** → `.env` → Edit:

```ini
APP_ENV=production

SITE_ROOT=/home3/surja8og/miamcharitabletrust.com/frontend
SITE_URL=https://miamcharitabletrust.com
CORS_ORIGIN=https://admin.miamcharitabletrust.com

DB_HOST=localhost
DB_NAME=surja8og_miamadmin
DB_USER=surja8og_miamadmin
DB_PASS=<password from §2>

JWT_SECRET=<new random value, see below>
SIGNUP_ALLOWED_EMAILS=<emails or @domain, comma separated>

MAIL_TRANSPORT=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<sender address>
SMTP_PASS=<app password>
MAIL_FROM="Mïam Admin"
```

- `JWT_SECRET`: generate it in cPanel Terminal with `php -r "echo bin2hex(random_bytes(48)), PHP_EOL;"`. Don't reuse a development value.
- Save, then right-click `.env` → **Change Permissions** → `600`.
- The backend refuses to work in production (500, reason in the log) if `MAIL_TRANSPORT` isn't `smtp`, if sign-up is `*`, or if `JWT_SECRET` is the example value.
- Optional, with defaults: `SESSION_IDLE_MINUTES` (30), `SESSION_MAX_HOURS` (12), `BACKUP_KEEP` (10), `AUDIT_RETENTION_DAYS` (15). `TRUST_PROXY=1` only if the site is put behind Cloudflare or another proxy.

## 6. Create the tables

cPanel → **Terminal**:

```bash
cd ~/miam-admin/backend
php bin/migrate.php
php bin/migrate.php --status     # shows PHP + MySQL versions; every migration "applied"
```

If `php` is an older version in the Terminal, use the full path cPanel shows in MultiPHP (e.g. `/opt/cpanel/ea-php83/root/usr/bin/php`).

## 7. Check, then make the super admin

1. Open `https://admin.miamcharitabletrust.com/api/v1/health` → `"status":"ok","database":"ok","schema":"ok"`.
2. Open `https://admin.miamcharitabletrust.com/` → redirects to the login page.
3. **Sign up** with the super admin's email (the code arrives by email), then in Terminal:
   ```bash
   cd ~/miam-admin/backend && php bin/super-admin.php their@email.com
   ```
4. Log in. The **Access Requests** icon appears in the top bar.

## 8. Hourly cleanup (cron)

cPanel → **Cron Jobs** → Common Settings: *Once Per Hour* → Command:

```
php /home3/surja8og/miam-admin/backend/bin/cleanup.php > /dev/null 2>&1
```

It removes expired login codes and rate-limit counters, audit entries older than 15 days, history beyond 10 versions per file and logs older than 30 days. (Without the cron job the same cleanup runs at most hourly after a login.)

## 9. Backups (C5)

After go-live, `/home3/surja8og/miamcharitabletrust.com` is the **only** up-to-date copy of the website (it isn't redeployed from git). The admin's history keeps 10 versions per file — that's undo, not a backup.

| Layer | What | How |
|---|---|---|
| 1 | Whole account | cPanel **Backup** / JetBackup: check it's on and how long it keeps copies |
| 2 | Website HTML and uploaded images (`frontend/new-images`), nightly | cron below (leaves out only `frontend/assets`; grows with uploads, so check the size of `~/backups` now and then) |
| 3 | Admin database | included in layer 1; manual: phpMyAdmin → Export |

Cron Jobs → *Once Per Day*:

```
mkdir -p ~/backups && tar -czf ~/backups/miam-html-$(date +\%F).tar.gz -C ~/miamcharitabletrust.com --exclude=frontend/assets frontend index.html && find ~/backups -name 'miam-html-*' -mtime +14 -delete
```

Restore test once: extract the newest archive into a temp folder and compare one edited file with the live one.

## 10. Checks after setup

| Check | Expected |
|---|---|
| `/api/v1/health` | `status: ok`, `database: ok`, `schema: ok` |
| `https://admin.miamcharitabletrust.com/.env`, `/backend/.env`, `/miam-admin/backend/.env` | 403 or 404 |
| `https://miamcharitabletrust.com/frontend/.env` | 403 |
| Login with an email code | code arrives; logged in; stays logged in on reload |
| Edit one text on a harmless section → **Open live page** | change visible on the website |
| History → **Restore** | website back to the original |
| A second account signs up → Access Requests → Approve | they can log in |
| `~/miam-admin/backend/storage/logs/app-<date>.log` | request lines, no repeated errors |
| Next morning | a new `~/backups/miam-html-*.tar.gz` |

## 11. Updating later

- **Admin code:** upload the changed files into `~/miam-admin/` (never overwrite `backend/.env` or `backend/storage/`). If the update adds a file to `database/migrations-mysql/`, run `php bin/migrate.php`. Until then the API answers 503 and `/health` shows `schema: pending` — by design.
- **Website:** don't re-upload `frontend/` from git; that would undo edits made in the admin. Never delete or rename anything in `frontend/new-images/` either: versions in History may still point to those images. For a structural change, download the current file from the server, change it, upload just that file.

## 12. Troubleshooting

| You see | Fix |
|---|---|
| 500 on every admin request | `.env` problem: read `~/miam-admin/backend/storage/logs/app-<date>.log` (last lines name the setting) |
| `/health` → `database: down` | DB name/user/password in `.env` (with the `surja8og_` prefix); user added to the database with all privileges |
| `/health` → `schema: pending` | run `php bin/migrate.php` |
| `/health` → `missingExtensions` | MultiPHP Manager → PHP 8.3 for the subdomain; MultiPHP INI Editor / ask the host to enable the listed extension |
| Login: "Request origin is not allowed" | `CORS_ORIGIN=https://admin.miamcharitabletrust.com` in `.env` |
| Codes don't arrive | `SMTP_*` values (Gmail needs an app password); the log has the mail error |
| Image upload says "too large" with a limit under 5 MB | PHP's limit is lower: add `deploy/cpanel-admin-web/.user.ini` to the admin's web folder (merge it if one exists), or raise `upload_max_filesize` and `post_max_size` in MultiPHP INI Editor |
| Image upload fails with "Something went wrong" | `storage/logs`: PHP must be able to create `new-images/` inside `SITE_ROOT` |
| Saves fail with "Component file not found" | `SITE_ROOT` path; the website files must be uploaded |
| 404 for everything under the admin domain | the stub `.htaccess` is missing (hidden file) or `mod_rewrite` is off |

## 13. Rollback

| Problem | Do |
|---|---|
| A bad edit went live | Admin → section → **History → Restore** |
| Many files damaged | restore `frontend/` from `~/backups/miam-html-*.tar.gz` or the account backup |
| New admin code broke something | put the previous `~/miam-admin/backend` files back (migrations only add things, so older code still runs) |
| Admin completely broken | the website is unaffected: it's static. Remove the stub `index.php` to take the admin offline |

## 14. Checklist

- [ ] §2 database + user
- [ ] §3 `miam-admin/` uploaded (no `.env`, no `tests/`)
- [ ] §4 stub in the admin web folder; website files + `.htaccess`; PHP 8.3 for the subdomain
- [ ] §5 `.env` (permissions 600) → **C1**
- [ ] §6 migrations applied
- [ ] §7 health OK, super admin set
- [ ] §8 cleanup cron → **C4**
- [ ] §9 backups on + nightly cron + restore test → **C5**
- [ ] §10 all checks pass
- [ ] Tick C1, C4, C5, F1–F3 in `pending-fixes.md`
