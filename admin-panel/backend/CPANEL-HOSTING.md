# Hosting the Mïam Admin Panel on cPanel

A complete, step-by-step guide to putting the admin panel (and, if needed, the website) live on the cPanel account. Follow the steps in order; each one says what it's for, exactly what to click or type, and how to check it worked.

| | |
|---|---|
| Website | https://miamcharitabletrust.com |
| Admin panel | https://admin.miamcharitabletrust.com |
| cPanel account home | `/home3/surja8og` |
| Server software | PHP 8.3, MySQL 5.7, Apache, no Node.js |
| Time needed | about 1 hour (plus upload time for the website, ~650 MB) |

**Contents**

1. [How it fits together](#1-how-it-fits-together)
2. [What you need before you start](#2-what-you-need-before-you-start)
3. [Step 1 — Prepare the upload files on your PC](#step-1--prepare-the-upload-files-on-your-pc)
4. [Step 2 — HTTPS for all domains](#step-2--https-for-all-domains)
5. [Step 3 — Create the MySQL database](#step-3--create-the-mysql-database)
6. [Step 4 — Upload the website](#step-4--upload-the-website)
7. [Step 5 — Upload the admin code](#step-5--upload-the-admin-code)
8. [Step 6 — Put the stub in the admin subdomain's folder](#step-6--put-the-stub-in-the-admin-subdomains-folder)
9. [Step 7 — Set the PHP version](#step-7--set-the-php-version)
10. [Step 8 — Create the settings file (.env)](#step-8--create-the-settings-file-env)
11. [Step 9 — Create the database tables](#step-9--create-the-database-tables)
12. [Step 10 — Check the backend](#step-10--check-the-backend)
13. [Step 11 — Create the super admin](#step-11--create-the-super-admin)
14. [Step 12 — Hourly cleanup job](#step-12--hourly-cleanup-job)
15. [Step 13 — Backups](#step-13--backups)
16. [Step 14 — Final checks](#step-14--final-checks)
17. [.env reference](#env-reference)
18. [Updating later](#updating-later)
19. [Troubleshooting](#troubleshooting)
20. [Rollback](#rollback)
21. [Command reference](#command-reference)
22. [Security notes](#security-notes)

---

## 1. How it fits together

```
/home3/surja8og/
├── miamcharitabletrust.com/            ← WEBSITE web folder → https://miamcharitabletrust.com
│   ├── index.html                        (redirects to frontend/pages/index/index.html)
│   ├── .htaccess                         (Step 4: no caching of .html, dotfiles blocked)
│   └── frontend/                         ← the admin panel edits files in here (SITE_ROOT)
│
├── admin.miamcharitabletrust.com/      ← ADMIN web folder → https://admin.miamcharitabletrust.com
│   ├── .well-known/                      (used by AutoSSL — leave it)
│   ├── .htaccess                         ┐ the "stub": 2 small files that hand every
│   └── index.php                         ┘ request to the backend below (Step 6)
│
└── miam-admin/                         ← PRIVATE: not reachable from the web
    ├── backend/                          PHP code, .env (settings), storage/ (logs, locks)
    ├── frontend/                         admin UI (served by the backend at /admin/)
    └── database/                         migrations-mysql/ (table definitions)
```

```
Browser ──HTTPS──▶ Apache ─┬─ miamcharitabletrust.com        → static files (the website)
                           └─ admin.miamcharitabletrust.com  → index.php (stub)
                                                                  │ loads
                                                                  ▼
                                                   miam-admin/backend (PHP)
                                                    ├─ edits ▶ miamcharitabletrust.com/frontend
                                                    └─ data  ▶ MySQL surja8og_miamadmin
```

**Why it's built this way**

- **The admin code is outside every web folder.** `backend/.env` holds the database password, the email password and the login secret. Anything inside a web folder could be downloaded; `miam-admin/` can't.
- **The website stays static.** Visitors only ever get plain HTML files. When an admin saves a change, the backend rewrites just that text inside the website's HTML file. If the admin panel is ever down, the website keeps working.
- **No Node.js needed.** The backend is plain PHP and runs on every request through Apache. There is no process to start, restart or keep alive.
- PHP runs as the cPanel user, which already owns the website folder, so saving needs no permission changes.

---

## 2. What you need before you start

| Item | Notes |
|---|---|
| cPanel login | with **File Manager**, **MySQL Databases**, **Terminal**, **Cron Jobs**, **MultiPHP Manager**, **SSL/TLS Status** |
| The repo on your PC | with this `admin-panel/` folder, and PowerShell (Windows) |
| Emails allowed to sign up | exact addresses and/or a whole domain, e.g. `@miamcharitabletrust.com` |
| An email account to send login codes | Gmail with an **app password**, or a mailbox created in cPanel (see [Email settings](#email-settings)) |
| Who will be super admin | the one person who approves other accounts |

**Already checked on this account (2026-10-24):** PHP 8.3 with all needed extensions, MySQL 5.7, outgoing SMTP to `smtp.gmail.com:587` is open, AutoSSL active for all three domain names.

**Do not use** cPanel's *Setup Node.js App* or *Application Manager* for this. They were for an earlier Node.js version of the backend; this version doesn't need them.

---

## Step 1 — Prepare the upload files on your PC

**What it's for:** two zip files with exactly the right content. The scripts leave out secrets (`.env`), logs and development files, and write the zip in a format that cPanel's *Extract* unpacks into proper folders. (Windows' built-in "Send to → Compressed folder" and `Compress-Archive` can produce zips that extract incorrectly on Linux; don't use them.)

Open PowerShell in the repo folder (`C:\Users\HP\Desktop\Github\COJAG\miam`) and run:

```powershell
# the admin panel: backend + admin UI + database migrations  (~260 KB)
powershell -ExecutionPolicy Bypass -File admin-panel\deploy\package-admin.ps1

# the website: index.html + frontend\  (~650 MB) — only if the website isn't on the server yet
powershell -ExecutionPolicy Bypass -File admin-panel\deploy\package-site.ps1
```

**Done when:** `admin-panel\miam-admin.zip` (and `admin-panel\miam-site.zip`) exist. Both are git-ignored.

> Upload the website from the **latest committed version** of the repo (`git pull` first, no local test edits). From go-live on, the server copy is the master copy of the website.

---

## Step 2 — HTTPS for all domains

**What it's for:** the login cookie only works over HTTPS, and browsers block plain-http images inside an https page.

1. cPanel → **SSL/TLS Status**.
2. Tick `miamcharitabletrust.com`, `www.miamcharitabletrust.com`, `admin.miamcharitabletrust.com` → **Run AutoSSL**.
3. Wait a few minutes, refresh.

**Done when:** all three rows show a green lock / "AutoSSL Domain Validated". *(Done on 2026-10-24; just confirm.)*

If a row shows a DNS error, that name doesn't point to this server yet: add an **A record** for it at the DNS provider with the server IP (shown on the cPanel home page as *Shared IP Address*), wait, and run AutoSSL again.

---

## Step 3 — Create the MySQL database

**What it's for:** stores admin accounts, pending login codes, the audit log, the version history of edited files and rate-limit counters.

1. cPanel → **MySQL Databases** (not the Wizard, not phpMyAdmin).
2. **Create New Database:** type `miamadmin` after the `surja8og_` prefix → **Create Database** → **Go Back**.
3. **MySQL Users → Add New User:**
   - Username: `miamadmin`
   - Password: **Password Generator** → copy it to a safe place → tick *I have copied this password* → **Use Password**
   - **Create User** → **Go Back**.
4. **Add User To Database:** user `surja8og_miamadmin`, database `surja8og_miamadmin` → **Add** → tick **ALL PRIVILEGES** → **Make Changes**.

**Done when:** under *Current Databases*, `surja8og_miamadmin` lists `surja8og_miamadmin` as a privileged user.

Write down for Step 8: database `surja8og_miamadmin`, user `surja8og_miamadmin`, the password.

---

## Step 4 — Upload the website

*Skip this step if the website is already in `/home3/surja8og/miamcharitabletrust.com/` (you see `index.html` and `frontend/` there).*

**What it's for:** the public website the admin panel edits.

1. cPanel → **File Manager** → open `/home3/surja8og/miamcharitabletrust.com/`.
2. **Upload** → choose `admin-panel\miam-site.zip` → wait until it shows 100% → back to File Manager.
   - If the upload fails because of its size, use FTP instead: cPanel → **FTP Accounts** for the login, then FileZilla, and upload the zip (or the files) to the same folder.
3. Right-click `miam-site.zip` → **Extract** → extract to `/home3/surja8og/miamcharitabletrust.com` → **Extract Files** → then delete the zip.
4. **Create the website's `.htaccess`:** click **Settings** (top right) → tick **Show Hidden Files (dotfiles)** → Save. Then **+ File** → name `.htaccess` → in `/home3/surja8og/miamcharitabletrust.com` → **Create**. Right-click it → **Edit** → paste:

   ```apache
   # Never serve dotfiles such as frontend/.env
   <FilesMatch "^\.">
       Require all denied
   </FilesMatch>

   # Component HTML is edited through the admin: browsers must re-check it,
   # so changes show up straight away.
   <IfModule mod_headers.c>
       <FilesMatch "\.html$">
           Header set Cache-Control "no-cache"
       </FilesMatch>
   </IfModule>
   ```

   **Save Changes**. (If the folder already had a `.htaccess`, add these lines to it instead of replacing it.)

**Done when:** https://miamcharitabletrust.com opens the home page with images, and https://miamcharitabletrust.com/frontend/.env shows **403 Forbidden**.

---

## Step 5 — Upload the admin code

**What it's for:** puts the PHP backend, the admin UI and the database migrations in the private folder.

1. File Manager → go to `/home3/surja8og/`.
2. **If a `miam-admin` folder already exists** (from the earlier Node.js attempt): right-click → **Rename** → `miam-admin-node-old`. (Delete it later, once everything works.)
3. **+ Folder** → `miam-admin` (in `/home3/surja8og`).
4. Open `miam-admin` → **Upload** → `admin-panel\miam-admin.zip` → back → right-click the zip → **Extract** → extract to `/home3/surja8og/miam-admin` → delete the zip.

**Done when:** these exist:

```
/home3/surja8og/miam-admin/backend/public/index.php
/home3/surja8og/miam-admin/backend/bin/migrate.php
/home3/surja8og/miam-admin/backend/storage/logs/
/home3/surja8og/miam-admin/frontend/pages/login.html
/home3/surja8og/miam-admin/database/migrations-mysql/0001_init.sql
```

and there is **no** `backend/.env` yet (it's created in Step 8).

---

## Step 6 — Put the stub in the admin subdomain's folder

**What it's for:** connects `https://admin.miamcharitabletrust.com` to the backend. The two files only pass requests on; there's nothing secret in them.

1. File Manager (hidden files shown) → open `/home3/surja8og/admin.miamcharitabletrust.com/`.
2. **Clean it up:** delete everything except `.well-known` and `cgi-bin` — for example an old `admin-panel` folder, `passenger.cjs`, or a `.htaccess` left by *Application Manager* / *Setup Node.js App*.
3. **+ File** → `index.php` → Edit → paste → Save:

   ```php
   <?php
   // Web folder of admin.miamcharitabletrust.com: hands every request to the backend,
   // which lives outside the web folder in /home3/surja8og/miam-admin/, so .env, code and
   // logs can never be downloaded.

   require dirname(__DIR__) . '/miam-admin/backend/public/index.php';
   ```

4. **+ File** → `.htaccess` → Edit → paste → Save:

   ```apache
   # Web folder of admin.miamcharitabletrust.com: every request goes to index.php, which loads
   # the backend from /home3/surja8og/miam-admin/ (outside the web folder).
   Options -Indexes
   DirectoryIndex index.php

   RewriteEngine On

   # AutoSSL validation files must stay reachable.
   RewriteRule ^\.well-known/ - [L]

   RewriteCond %{REQUEST_URI} !^/index\.php$
   RewriteRule ^ index.php [L]
   ```

   (Both files are also in the repo: `admin-panel/deploy/cpanel-admin-web/` — you can upload them instead of pasting.)

**Done when:** the folder contains `.well-known/`, `cgi-bin/`, `.htaccess`, `index.php` and nothing else. (Opening the admin site now shows an error — expected until Step 8.)

---

## Step 7 — Set the PHP version

**What it's for:** the backend needs PHP 8.2 or newer; cPanel can use a different version per domain.

1. cPanel → **MultiPHP Manager**.
2. Tick `admin.miamcharitabletrust.com` → choose **PHP 8.3** (`ea-php83`) in the dropdown on the right → **Apply**.

**Done when:** the table shows PHP 8.3 for `admin.miamcharitabletrust.com`.

---

## Step 8 — Create the settings file (.env)

**What it's for:** tells the backend where the website is, how to reach the database and how to send email. It's the only file you edit by hand.

1. File Manager → `/home3/surja8og/miam-admin/backend/` → **+ File** → `.env` → **Create** → right-click → **Edit**.
2. Paste this and replace every `<…>`:

```ini
# ── Mode ──────────────────────────────────────────────────────────────
APP_ENV=production

# ── Where the website is ──────────────────────────────────────────────
SITE_ROOT=/home3/surja8og/miamcharitabletrust.com/frontend
SITE_URL=https://miamcharitabletrust.com
CORS_ORIGIN=https://admin.miamcharitabletrust.com

# ── Database (Step 3) ─────────────────────────────────────────────────
DB_HOST=localhost
DB_PORT=3306
DB_NAME=surja8og_miamadmin
DB_USER=surja8og_miamadmin
DB_PASS="<database password from Step 3>"

# ── Login security ────────────────────────────────────────────────────
# 96 random hex characters — generate it, see below. Never reuse a development value.
JWT_SECRET=<generated secret>

# Who may sign up: exact emails and/or @domain, comma separated. "*" is refused in production.
SIGNUP_ALLOWED_EMAILS=<someone@gmail.com,@miamcharitabletrust.com>

# ── Email for login codes ─────────────────────────────────────────────
MAIL_TRANSPORT=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<sender@gmail.com>
SMTP_PASS="<16-character Gmail app password>"
MAIL_FROM="Mïam Admin"
```

3. **Generate `JWT_SECRET`:** cPanel → **Terminal** → run the line below → copy the output into `.env`:

   ```bash
   php -r "echo bin2hex(random_bytes(48)), PHP_EOL;"
   ```

4. **Save Changes**, close the editor.
5. Right-click `.env` → **Change Permissions** → only **Owner: Read + Write** ticked (= `600`) → **Change Permissions**.

**Rules for the file**

- One setting per line, `NAME=value`, no spaces around `=`.
- Put values with spaces, `#`, quotes or other special characters in **double quotes** (as with the passwords above). An unquoted value is cut at ` #` (treated as a comment).
- Lines starting with `#` are comments.
- After changing `.env`, nothing needs restarting: it's read on the next request.

The backend refuses to work in production (every request answers 500, with the reason in the log) if `MAIL_TRANSPORT` isn't `smtp`, if `SIGNUP_ALLOWED_EMAILS` is `*`, if `JWT_SECRET` is shorter than 32 characters or still `change-me`, or if a required value is missing. All settings, with their defaults, are listed in the [.env reference](#env-reference).

### Email settings

| Sender | Settings |
|---|---|
| **Gmail / Google Workspace** | `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`, `SMTP_USER` = the full address, `SMTP_PASS` = an **app password** (Google Account → Security → 2-Step Verification on → App passwords → create one; 16 characters, no spaces). The normal Gmail password does **not** work. |
| **Mailbox on this cPanel account** (e.g. `no-reply@miamcharitabletrust.com`) | Create it in cPanel → **Email Accounts**; then *Connect Devices* shows the server name. Usually `SMTP_HOST=mail.miamcharitabletrust.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER` = the full address, `SMTP_PASS` = its password. |

`MAIL_FROM` can be just a display name (`"Mïam Admin"`, the address is then taken from `SMTP_USER`) or a full `"Mïam Admin <no-reply@miamcharitabletrust.com>"`. With Gmail, the address must be the Gmail account itself or an alias configured in it.

---

## Step 9 — Create the database tables

**What it's for:** creates the six `miam_…` tables in the empty database.

cPanel → **Terminal**:

```bash
cd ~/miam-admin/backend
php -v                        # must say PHP 8.2 or higher
php bin/migrate.php
php bin/migrate.php --status
```

Expected:

```
applied  0001_init
Done: 1 migration(s) applied.
PHP   8.3.x
MySQL 5.7.23-23

applied  0001_init
```

- If `php -v` shows an older version, use the full path of PHP 8.3 instead of `php` in every command: `/opt/cpanel/ea-php83/root/usr/bin/php bin/migrate.php`.
- `Access denied for user` → the DB user/password in `.env`, or the user wasn't added to the database (Step 3.4).
- Safe to run again at any time: it only applies what's missing.

---

## Step 10 — Check the backend

Open in the browser:

| Address | Expected |
|---|---|
| https://admin.miamcharitabletrust.com/api/v1/health | `{"success":true,…,"data":{"status":"ok","database":"ok","schema":"ok","missingExtensions":[]}}` |
| https://admin.miamcharitabletrust.com/ | redirects to the **login page** |
| https://admin.miamcharitabletrust.com/.env | 403 or 404 |
| https://admin.miamcharitabletrust.com/backend/.env | 404 |

If any of these is different, see [Troubleshooting](#troubleshooting) before going on.

---

## Step 11 — Create the super admin

**What it's for:** the super admin approves everyone else (*Access Requests*). New sign-ups can't log in until approved. Exactly one super admin exists; it can only be set from the server.

1. Open https://admin.miamcharitabletrust.com → **Sign up** tab → name + the super admin's email (it must be allowed by `SIGNUP_ALLOWED_EMAILS`) → **Send code**.
2. Enter the 6-digit code from the email. The page says the account waits for approval and goes to the website — expected.
3. cPanel → **Terminal**:

   ```bash
   cd ~/miam-admin/backend
   php bin/super-admin.php their@email.com
   ```

   → `<Name> <their@email.com> is now the super admin.`
4. Back on the admin site → **Log in** → email → code.

**Done when:** you're in the admin panel and the **Access Requests** icon (shield) is in the top bar.

To approve someone later: they sign up → super admin → **Access Requests → Pending requests → Approve as admin**. To remove access: **Admins → Revoke access**. To hand the super admin role to someone else, run `php bin/super-admin.php <new email>` (the previous one becomes a normal admin).

---

## Step 12 — Hourly cleanup job

**What it's for:** deletes expired login codes and rate-limit counters, audit entries older than 15 days, history beyond 10 versions per file and log files older than 30 days. (Without the job, the same cleanup also runs at most once an hour after someone logs in, but a cron job keeps it regular.)

cPanel → **Cron Jobs** → *Add New Cron Job*:

- Common Settings: **Once Per Hour (0 * * * *)**
- Command:

  ```
  php /home3/surja8og/miam-admin/backend/bin/cleanup.php > /dev/null 2>&1
  ```

  (If `php` isn't 8.2+ on this server — Step 9 — use `/opt/cpanel/ea-php83/root/usr/bin/php` instead.)
- **Add New Cron Job**.

Optional: set *Cron Email* at the top of the page to receive mail only if the command fails (remove `> /dev/null 2>&1` to get output by mail).

---

## Step 13 — Backups

**Why it matters:** after go-live, the files in `/home3/surja8og/miamcharitabletrust.com` are the **only** up-to-date copy of the website — every admin edit is saved there, not in git. The admin panel's *History* keeps the last 10 versions of each section; that's undo, not a backup.

1. **Account backups:** cPanel → **Backup** or **JetBackup** — check that automatic backups are on and how many days they keep (ask the host if unsure). They include files and MySQL.
2. **Nightly copy of the website's HTML and uploaded images** (`frontend/new-images`; only `frontend/assets` is left out, so it grows with uploads): **Cron Jobs** → *Once Per Day (0 0 * * *)* →

   ```
   mkdir -p ~/backups && tar -czf ~/backups/miam-html-$(date +\%F).tar.gz -C ~/miamcharitabletrust.com --exclude=frontend/assets frontend index.html && find ~/backups -name 'miam-html-*' -mtime +14 -delete
   ```

   This keeps 14 daily archives in `/home3/surja8og/backups/` (outside the web folders).
3. **Database copy** (occasionally, or before big changes): cPanel → **phpMyAdmin** → `surja8og_miamadmin` → **Export** → Quick → SQL → **Go**.
4. **Restore test (once):** in File Manager, extract the newest `backups/miam-html-*.tar.gz` into a temporary folder, open one edited component file, compare it with the live one, then delete the temporary folder.

---

## Step 14 — Final checks

| # | Check | Expected |
|---|---|---|
| 1 | `/api/v1/health` | `status: ok`, `database: ok`, `schema: ok` |
| 2 | Log in with an email code | code arrives within a minute; you stay logged in after reloading |
| 3 | Pick a harmless section → change one word → **Save** | "Changes saved — they're live on the website" |
| 4 | **Open live page** | the change is visible on miamcharitabletrust.com (hard refresh: Ctrl+F5) |
| 5 | **History → Restore** the version before your change | the website shows the original text again |
| 6 | A second person signs up → you approve them | they can log in and edit; they don't see Access Requests |
| 7 | https://admin.miamcharitabletrust.com/.env and https://miamcharitabletrust.com/frontend/.env | 403 / 404 |
| 8 | `~/miam-admin/backend/storage/logs/app-<today>.log` | one line per request, no repeated `"level":"error"` lines |
| 9 | Next day | a new `~/backups/miam-html-*.tar.gz` |
| 10 | 30 minutes without activity in the admin | you're sent to the login page ("session ended") |

When all pass: delete `/home3/surja8og/miam-admin-node-old` (Step 5) if it exists, and tick C1, C4, C5, F1–F3, F5 in `admin-panel/pending-fixes.md`.

---

## .env reference

All settings read by `backend/src/Config.php`. Only the ones marked **required** must be set; the others have defaults.

| Setting | Required | Default | Allowed / notes |
|---|---|---|---|
| `APP_ENV` | | `development` | `development` or `production`. Production: secure cookie, HSTS, no stack traces, and the checks above. **Use `production` on the server.** |
| `SITE_ROOT` | on the server | `../../frontend` (the repo's site) | Absolute path of the website's `frontend` folder: `/home3/surja8og/miamcharitabletrust.com/frontend`. The backend can't read or write outside it. |
| `SITE_URL` | on the server | empty | The website's address, `https://miamcharitabletrust.com`. Used for preview links, image thumbnails and the security policy. Empty = the backend serves the site itself (local development only). |
| `CORS_ORIGIN` | recommended | empty | Comma list of origins allowed to call the API; set it to `https://admin.miamcharitabletrust.com`. |
| `DB_HOST` | | `localhost` | |
| `DB_PORT` | | `3306` | 1–65535 |
| `DB_NAME` | **yes** | — | `surja8og_miamadmin` |
| `DB_USER` | **yes** | — | `surja8og_miamadmin` |
| `DB_PASS` | | empty | quote it |
| `JWT_SECRET` | **yes** | — | at least 32 characters; signs login cookies and protects login codes. Changing it logs everyone out. |
| `SIGNUP_ALLOWED_EMAILS` | | empty (= nobody can sign up) | Comma list of exact emails and/or `@domain.com`. `*` = anyone (refused in production). |
| `MAIL_TRANSPORT` | | `console` | `smtp` (required in production) or `console` (writes codes to the log — development only). |
| `SMTP_HOST` | with `smtp` | — | e.g. `smtp.gmail.com` |
| `SMTP_PORT` | | `587` | 587 (STARTTLS) or 465 (with `SMTP_SECURE=true`) |
| `SMTP_SECURE` | | `false` | `true` = TLS from the start (port 465); `false` = STARTTLS (port 587) |
| `SMTP_USER` | | empty | full email address |
| `SMTP_PASS` | | empty | quote it; Gmail needs an app password |
| `MAIL_FROM` | with `smtp` | — | display name, or `"Name <address>"` |
| `SESSION_IDLE_MINUTES` | | `30` | 5–240. Logged out after this long without activity. |
| `SESSION_MAX_HOURS` | | `12` | 1–24. A new email code is needed after this long even when active. |
| `OTP_TTL_MINUTES` | | `10` | 1–30. How long a login code is valid. |
| `OTP_MAX_ATTEMPTS` | | `5` | 1–10. Wrong tries before a code is destroyed. |
| `OTP_RESEND_SECONDS` | | `60` | Wait before a new code can be requested. |
| `OTP_REQUEST_LIMIT` | | `5` | Code requests per IP per 15 minutes. |
| `OTP_VERIFY_LIMIT` | | `10` | Code checks per IP per 15 minutes. |
| `BACKUP_KEEP` | | `10` | 1–500. Versions kept in each section's History. |
| `AUDIT_RETENTION_DAYS` | | `15` | 1–3650. Audit log entries older than this are deleted. |
| `TRUST_PROXY` | | `0` | Number of proxies in front of the server. Keep `0` on cPanel; `1` only if the site is put behind Cloudflare (proxied). |
| `LOG_LEVEL` | | `info` | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent` |

There is also a general limit of 300 API requests per IP per 15 minutes (not configurable).

---

## Updating later

**Admin panel code**

1. On your PC: `git pull`, then `powershell -ExecutionPolicy Bypass -File admin-panel\deploy\package-admin.ps1`.
2. File Manager → `/home3/surja8og/miam-admin/` → upload `miam-admin.zip` → **Extract** (confirm overwriting) → delete the zip. The zip contains no `.env` and no `storage/` content, so your settings and logs are kept.
3. If the update added a file in `database/migrations-mysql/`: Terminal → `cd ~/miam-admin/backend && php bin/migrate.php`. Until you do, the API answers 503 and `/api/v1/health` shows `schema: pending` — this protects the data.
4. Check `/api/v1/health`.

**Website**

- **Never re-upload the whole `frontend/` from git** after go-live: it would wipe out every edit made through the admin panel.
- For a change to a page's structure (a new section, new component, new image): download the current file from the server, make the change, upload just that file. If you add a new editable section, the developer also adds it to `backend/registry/pages.json` and uploads the admin code.
- To bring admin edits back into git: download the changed component files from the server (or a `miam-html` backup) and commit them.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Admin site: **500 Internal Server Error** (or a JSON 500) on every page | A setting in `.env` is wrong or missing. Open `~/miam-admin/backend/storage/logs/app-<today>.log`; the last `"level":"fatal"` line names it (e.g. `"DB_NAME" is required`, `JWT_SECRET still has the example value`). |
| Admin site: **500** right after Step 6, and the cPanel *Errors* page says `Options not allowed here` | The host doesn't allow `Options` in `.htaccess`: delete the line `Options -Indexes` from the stub's `.htaccess`. |
| Admin site: **404 for everything**, or a file listing | The stub's `.htaccess` is missing (hidden file) or misspelled, or `index.php` isn't in `/home3/surja8og/admin.miamcharitabletrust.com/` (Step 6). |
| Admin site: **blank page / "Failed opening required"** | `miam-admin` isn't directly in `/home3/surja8og/` next to the subdomain folder, or it's nested one level too deep (`miam-admin/miam-admin/backend`). The stub expects `/home3/surja8og/miam-admin/backend/public/index.php`. |
| `/health` → `"database":"down"` | `DB_NAME` / `DB_USER` / `DB_PASS` (with the `surja8og_` prefix; password in quotes); user added to the database with ALL PRIVILEGES (Step 3.4). |
| `/health` → `"schema":"pending"` (other pages 503) | Run `php bin/migrate.php` (Step 9). |
| `/health` → `"schema":"changed"` | A file in `database/migrations-mysql/` differs from what was applied. Re-upload the admin code from git; never edit applied migrations. |
| `/health` → `missingExtensions` not empty | MultiPHP Manager → PHP 8.3 for the admin subdomain (Step 7); if still missing, cPanel → *Select PHP Version* / ask the host to enable the listed extension. |
| Sign-up: **"This email is not allowed to sign up"** | Add the address or its `@domain` to `SIGNUP_ALLOWED_EMAILS`. |
| **"Could not send the email"**, or codes never arrive | Log line `Failed to send OTP email` shows the reason. Gmail: use an app password, not the account password; `SMTP_USER` = full address. Check the spam folder. |
| **"Request origin is not allowed"** when logging in | `CORS_ORIGIN=https://admin.miamcharitabletrust.com` missing in `.env`. |
| Logged in, but reloading goes back to the login page | The site isn't opened over **https**, or the browser blocks cookies. Use https://admin.miamcharitabletrust.com. |
| **"Your account is waiting for approval"** | The super admin approves it in Access Requests (or run `bin/super-admin.php` for the first account). |
| **"Too many code requests from this network"** | Rate limit (5 code requests per 15 min per IP). Wait 15 minutes. |
| Saving: **"Component file not found"** | `SITE_ROOT` path is wrong, or the website files aren't uploaded (Step 4). |
| Saving: **"Someone else changed this section…"** | The file changed since the editor was opened (another admin, or a restore). Reload the page and redo the change. |
| Saving: **"…would have damaged the section's structure"** | The edit was refused to protect the page (e.g. HTML typed into a field broke its layout). Nothing was changed. Simplify the text; report it if it persists. |
| Saving works but the website doesn't change | Browser cache: hard refresh (Ctrl+F5). Check the website's `.htaccess` (Step 4). |
| Image thumbnails show "No Image" in the editor | `SITE_URL` must be `https://miamcharitabletrust.com`; the path must exist under `frontend/assets/`. |
| `php bin/...` in Terminal: syntax errors or "requires PHP 8.2" | The Terminal's default `php` is older: use `/opt/cpanel/ea-php83/root/usr/bin/php`. |

**Where to look:** `~/miam-admin/backend/storage/logs/app-YYYY-MM-DD.log` — one JSON line per request plus errors (`"level":"error"` / `"fatal"`). Every error response also contains a `requestId` that appears in the log line.

---

## Rollback

| Problem | What to do |
|---|---|
| A wrong edit went live | Admin → the section → **History** → **Restore** the version before it. |
| Several files damaged | Restore `frontend/` from `~/backups/miam-html-<date>.tar.gz` (Extract over the folder) or from the account backup. |
| A new admin-code version misbehaves | Upload the previous `miam-admin.zip` (keep the last one on your PC). Migrations only ever add, so older code keeps working with a newer database. |
| Take the admin offline immediately | Rename `/home3/surja8og/admin.miamcharitabletrust.com/index.php` to `index.php.off`. The website is unaffected. Rename back to restore. |
| Lost access to every admin account | Terminal: `cd ~/miam-admin/backend && php bin/super-admin.php <existing account email>`. |

---

## Command reference

Run in cPanel **Terminal** from `~/miam-admin/backend` (use `/opt/cpanel/ea-php83/root/usr/bin/php` if `php -v` is below 8.2):

| Command | What it does |
|---|---|
| `php bin/migrate.php` | Creates / updates the database tables (only what's missing). |
| `php bin/migrate.php --status` | Shows the PHP and MySQL versions and each migration as applied / pending / changed. |
| `php bin/super-admin.php <email>` | Makes an existing account the super admin (the previous one becomes an admin). |
| `php bin/cleanup.php` | Runs the cleanup now and prints what it removed. |
| `php -r "echo bin2hex(random_bytes(48)), PHP_EOL;"` | Generates a new `JWT_SECRET`. |
| `tail -n 50 storage/logs/app-$(date +%F).log` | Shows today's last 50 log lines. |

---

## Security notes

- `backend/.env` (permissions 600) and everything in `miam-admin/` stay outside the web folders. Never upload `.env` or the `miam-admin` folder into a web folder, and never paste passwords into chats or tickets.
- Login is by emailed one-time code only; there are no passwords to steal. Codes are stored hashed, expire after 10 minutes, allow 5 wrong tries, and requests are rate limited per IP.
- The session cookie is `HttpOnly`, `Secure`, `SameSite=Strict`; changes must come from the admin's own origin.
- Admins can only change text and images inside files listed in `backend/registry/pages.json`; rich text goes through an allow-list that drops scripts and embeds; every save is checked so untouched parts of the file stay byte-identical; every save and restore is in the audit log and in the section's History.
- Keep `SIGNUP_ALLOWED_EMAILS` tight (exact emails or the organisation's domain) and revoke accounts that are no longer needed in Access Requests.
- If `.env` was ever exposed, generate a new `JWT_SECRET` (logs everyone out), change the database password (cPanel → MySQL Databases → change password, then `.env`) and create a new email app password.
