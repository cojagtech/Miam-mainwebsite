# Deploying the admin panel

Short reference. The full step-by-step guide (database, `.env`, cron jobs, backups, checks, troubleshooting) is [`../backend/CPANEL-HOSTING.md`](../backend/CPANEL-HOSTING.md). Rehearse locally first with [`../xampp-test.md`](../xampp-test.md).

**Target:** the cPanel account `/home3/surja8og` (PHP 8.3, MySQL 5.7, no Node.js). The website keeps its own folder; the admin code lives outside every web folder.

```
/home3/surja8og/miamcharitabletrust.com/         website (SITE_ROOT = …/frontend)  → https://miamcharitabletrust.com
/home3/surja8og/admin.miamcharitabletrust.com/   only the stub from cpanel-admin-web/ → https://admin.miamcharitabletrust.com
/home3/surja8og/miam-admin/                      backend/ frontend/ database/ (private)
```

## Files in this folder

| File | What it is |
|---|---|
| `package-admin.ps1` | Builds `admin-panel/miam-admin.zip` (backend, admin UI, migrations; no `.env`, logs or tests) for upload to `miam-admin/` |
| `package-site.ps1` | Builds `admin-panel/miam-site.zip` (the website: `index.html` + `frontend/`, without `.env` / `.DS_Store` / `*.py`) for the first upload of the website |
| `cpanel-admin-web/index.php` | Stub for the admin subdomain's web folder: loads `../miam-admin/backend/public/index.php` |
| `cpanel-admin-web/.htaccess` | Sends every request to that stub (keeps `.well-known/` for AutoSSL) |
| `ecosystem.config.cjs`, `nginx.conf.example` | For the **Node** version (`backend-node/`) on a VPS only; not used on cPanel |

## Commands on the server (cPanel Terminal)

```bash
cd ~/miam-admin/backend
php bin/migrate.php              # create / update tables
php bin/migrate.php --status     # PHP + MySQL versions, each migration applied / pending / changed
php bin/super-admin.php <email>  # make an existing account the (one) super admin
php bin/cleanup.php              # housekeeping; run hourly from cron
```

## Updating

1. `package-admin.ps1` → upload the zip into `~/miam-admin/` → Extract, replacing files. `backend/.env` and `backend/storage/` are not in the zip, so they're kept.
2. If the update added a migration: `php bin/migrate.php` (until then the API answers 503 and `/api/v1/health` shows `schema: pending`).
3. Check `https://admin.miamcharitabletrust.com/api/v1/health`.

**Never** re-upload the website's `frontend/` from git after go-live: the server copy holds the edits made through the admin.
