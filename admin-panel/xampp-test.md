# Local test on XAMPP (production layout)

A rehearsal of `server-setup.md` on this PC, with the **PHP backend**, Apache and MariaDB from XAMPP, in the same folder layout as the cPanel account. Two ports stand in for the two domains.

| | Folder | Open | Stands in for |
|---|---|---|---|
| Website | `C:\xampp\htdocs\miam-site\` (copy of `index.html` + `frontend\`) | http://localhost:8081 | `/home3/surja8og/miamcharitabletrust.com/` |
| Admin web folder | `C:\xampp\php-rehearsal\admin-web\` (only `index.php` + `.htaccess` from `deploy/cpanel-admin-web/`) | http://localhost:8083/admin/ | `/home3/surja8og/admin.miamcharitabletrust.com/` |
| Admin code | `C:\xampp\php-rehearsal\miam-admin\` (`backend\`, `frontend\`, `database\`) | — (not reachable from the web) | `/home3/surja8og/miam-admin/` |
| Database | MariaDB database `miam_rehearsal` | — | `surja8og_miamadmin` |

```
Browser ─▶ :8081 (Apache) ─▶ C:\xampp\htdocs\miam-site                       website
Browser ─▶ :8083 (Apache) ─▶ admin-web\index.php ─▶ miam-admin\backend ─ edits ─▶ …\miam-site\frontend
```

The admin edits the files in `C:\xampp\htdocs\miam-site\frontend`, exactly as it will edit `/home3/surja8og/miamcharitabletrust.com/frontend`. The repo's `frontend\` is not touched.

Port 8082 still holds the earlier **Node** rehearsal (Apache proxy to `C:\xampp\miam-admin` on :5050, started with `start-xampp-admin.bat`). It's no longer needed; see *Undo* to remove it.

---

## Start / stop

1. XAMPP Control Panel → **Apache** and **MySQL** → *Start*.
2. Open **http://localhost:8083/admin/** and sign up / log in. With `MAIL_TRANSPORT=console` the code is written to `C:\xampp\php-rehearsal\miam-admin\backend\storage\logs\app-<date>.log` (search for `is: `).
3. First account: make it super admin from a terminal:
   ```
   cd C:\xampp\php-rehearsal\miam-admin\backend
   C:\xampp\php\php.exe bin\super-admin.php you@example.com
   ```

There is no separate backend process: Apache runs the PHP code on each request.

## What was configured (2026-10-24)

- `C:\xampp\apache\conf\extra\httpd-vhosts.conf`: a block at the end (original saved as `httpd-vhosts.conf.bak-miam-php`):
  ```apache
  Listen 8083
  <VirtualHost *:8083>
      DocumentRoot "C:/xampp/php-rehearsal/admin-web"
      <Directory "C:/xampp/php-rehearsal/admin-web">
          Options -Indexes
          AllowOverride All          # the stub's .htaccess does the rewriting
          Require all granted
      </Directory>
  </VirtualHost>
  ```
- `C:\xampp\php-rehearsal\miam-admin\backend\.env`:
  ```ini
  APP_ENV=development            # production requires HTTPS + SMTP, which this rehearsal doesn't have
  DB_NAME=miam_rehearsal         # DB_USER=root, empty password (XAMPP default)
  SITE_ROOT=C:/xampp/htdocs/miam-site/frontend
  SITE_URL=http://localhost:8081
  CORS_ORIGIN=http://localhost:8083
  MAIL_TRANSPORT=console
  JWT_SECRET=<random>  SIGNUP_ALLOWED_EMAILS=*
  ```
- Database `miam_rehearsal` created; tables by `php bin/migrate.php`.

Verified on 2026-10-24 through Apache: health OK; admin UI served; `.env`, code and `.htaccess` not reachable (403/404); full login, Access Requests, pages, save / history / restore test suites passing.

## Update the rehearsal from the repo

**Admin code** (keeps `.env` and `storage\`), PowerShell:
```powershell
robocopy "C:\Users\HP\Desktop\Github\COJAG\miam\admin-panel\backend" "C:\xampp\php-rehearsal\miam-admin\backend" /E /XD tests storage /XF .env
robocopy "C:\Users\HP\Desktop\Github\COJAG\miam\admin-panel\frontend" "C:\xampp\php-rehearsal\miam-admin\frontend" /E
robocopy "C:\Users\HP\Desktop\Github\COJAG\miam\admin-panel\database" "C:\xampp\php-rehearsal\miam-admin\database" /E
cd C:\xampp\php-rehearsal\miam-admin\backend; C:\xampp\php\php.exe bin\migrate.php
```

**Website** (this **discards** edits made through the rehearsal admin):
```powershell
robocopy "C:\Users\HP\Desktop\Github\COJAG\miam\frontend" "C:\xampp\htdocs\miam-site\frontend" /E /XF .env .DS_Store *.py
```

## Everyday development (without Apache)

From `admin-panel\backend`: double-click `start-dev.bat` (PHP's built-in server on http://localhost:5000, database `miam_admin`, edits the repo's own `frontend\`, codes shown in the window). See `backend/README.md`.

## Troubleshooting

| You see | Fix |
|---|---|
| :8083 doesn't answer | Apache not running, or started before the vhost was added: restart Apache |
| `/api/v1/health` → `database: down` | MySQL not running in XAMPP |
| `/api/v1/health` → `schema: pending` | `php bin\migrate.php` in the rehearsal's backend folder |
| 500 with a `config` reason | `.env` in `C:\xampp\php-rehearsal\miam-admin\backend` |
| Page works on :8081 but not at `localhost/miam-site` | expected: use :8081, which serves the site at `/` like the real domain |

## Undo

1. Stop Apache.
2. Restore the vhosts file: `copy /Y C:\xampp\apache\conf\extra\httpd-vhosts.conf.bak-miam-php C:\xampp\apache\conf\extra\httpd-vhosts.conf` (that copy still has the :8081 website and :8082 Node blocks; the older `httpd-vhosts.conf.bak-miam` has neither).
3. Delete `C:\xampp\php-rehearsal`, and the database: `C:\xampp\mysql\bin\mysql.exe -u root -e "DROP DATABASE miam_rehearsal"`.
4. Node rehearsal leftovers, if no longer wanted: `C:\xampp\miam-admin` and the :8082 block in the vhosts file.
