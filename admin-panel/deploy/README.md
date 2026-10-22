# Deploying the website and admin panel

Short command reference. The full plan (what to prepare, the cPanel alternative, backups, checks, rollback) is in [`../server-setup.md`](../server-setup.md).

**Layout (decided 2026-10-19):** one server (VPS, or cPanel with Node.js), two folders, two domains. The website is uploaded once and after that changed only through the admin.

```
/var/www/miam-site/     website (contains frontend/)      → https://miamcharitabletrust.com
/var/www/miam-admin/    this admin-panel folder            → https://admin.miamcharitabletrust.com
```

The files in this folder:

| File | What it is |
|---|---|
| `ecosystem.config.cjs` | PM2 process file for the backend |
| `nginx.conf.example` | Nginx for both domains (static site + reverse proxy to the backend) |

---

## 1. One-time server setup

These steps assume Ubuntu with sudo; adjust for cPanel.

1. **Install** Node.js 20+, PM2 (`npm i -g pm2`), Nginx and Certbot.
2. **Upload**
   - Upload the repo's `index.html` and `frontend/` to `/var/www/miam-site/`.
   - Upload `admin-panel/` to `/var/www/miam-admin/`.
   - The admin panel must **not** be inside the website's folder.
3. **User and permissions.** Run the backend as its own user, e.g. `miam`:
   ```bash
   sudo adduser --system --group miam
   sudo chown -R miam:miam /var/www/miam-admin
   sudo chown -R miam:www-data /var/www/miam-site               # backend (owner) writes, Nginx reads
   sudo find /var/www/miam-site -type d -exec chmod 755 {} \;
   sudo find /var/www/miam-site -type f -exec chmod 644 {} \;
   sudo mkdir -p /var/log/miam-admin && sudo chown miam:miam /var/log/miam-admin
   ```
4. **`.env`** in `/var/www/miam-admin/backend/` (start from `.env.example`):
   ```
   NODE_ENV=production
   PORT=5000
   SITE_ROOT=/var/www/miam-site/frontend
   SITE_URL=https://miamcharitabletrust.com
   DATABASE_URL=<client's Supabase session pooler URL>
   JWT_SECRET=<new 48-byte random hex — never reuse the development one>
   SIGNUP_ALLOWED_EMAILS=<real emails or @miamcharitabletrust.com — not *>
   MAIL_TRANSPORT=smtp
   SMTP_HOST=… SMTP_PORT=587 SMTP_USER=… SMTP_PASS=…
   MAIL_FROM="Mïam Admin <no-reply@miamcharitabletrust.com>"
   ```
   The server refuses to start in production if `MAIL_TRANSPORT` isn't `smtp`, if sign-up is `*`, or if `JWT_SECRET` is the example value.
5. **Install and migrate** (as `miam`):
   ```bash
   cd /var/www/miam-admin/backend
   npm ci --omit=dev
   npm run db:migrate && npm run db:status
   ```
6. **Start with PM2:**
   ```bash
   pm2 start ../deploy/ecosystem.config.cjs
   pm2 save
   pm2 startup    # run the command it prints, so the backend starts after a reboot
   ```
7. **Nginx + HTTPS:** copy `nginx.conf.example`, adjust the domains, enable it, then run `certbot --nginx …` (the exact commands are at the top of the file). HTTPS is required: the login cookie is `Secure` in production.
8. **Super admin:** the person signs up at `https://admin.miamcharitabletrust.com/admin/`, then:
   ```bash
   npm run user:super-admin -- their@email.com
   ```

## 2. Check

- `curl https://admin.miamcharitabletrust.com/api/v1/health` returns `"database":"ok"`.
- `pm2 logs miam-admin` has no `SITE_ROOT is missing or not writable` warning.
- Log in, edit one text on a test section, check it on the website, then **History → Restore** it.
- The server can send mail: a login code arrives. Some hosts block outgoing port 587; ask the host to open it if codes don't arrive.

## 3. Backups (important)

After go-live the server copy of `/var/www/miam-site` is the **only** up-to-date version of the site's text and images, because it isn't redeployed from git.

- Turn on the host's **daily snapshots** or backups that include `/var/www/miam-site`.
- The admin's version history (in Supabase) covers individual edits, not a lost server.
- Optional: copy the folder off the server every week, e.g. `rsync -a server:/var/www/miam-site/ ./miam-site-backup/`.

## 4. Updating the admin later

```bash
cd /var/www/miam-admin && <upload or git pull the new admin-panel files>
cd backend && npm ci --omit=dev && npm run db:migrate
pm2 restart miam-admin
```

Don't overwrite `/var/www/miam-site` with files from git after go-live. That would undo edits made in the admin.
