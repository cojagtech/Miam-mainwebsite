# Server Setup Plan (C1, C4, C5)

Plan for putting the website and the admin panel on the production server. It covers the three remaining server items in `pending-fixes.md`:

| ID | What |
|---|---|
| **C1** | Point the admin backend at the website folder (`SITE_ROOT`, `SITE_URL`) |
| **C4** | Server setup: folders, permissions, Node + PM2, Nginx, HTTPS |
| **C5** | Scheduled backups of the website folder |

Status: **plan only, nothing done yet** (2026-10-22). Ready-made files are in `admin-panel/deploy/`:
- `ecosystem.config.cjs` (PM2)
- `nginx.conf.example` (Nginx)
- `README.md` (short command reference)

---

## 0. Decided layout

One server, two folders, two domains. The website is uploaded **once** and after that changed **only through the admin**; it is not redeployed from git.

```
/var/www/miam-site/            ← website: index.html + frontend/      → https://miamcharitabletrust.com
/var/www/miam-admin/           ← the admin-panel folder               → https://admin.miamcharitabletrust.com
        ├── backend/           ← Node API (PM2), port 5000, only reachable through Nginx
        ├── frontend/          ← admin UI, served by the backend at /admin
        ├── database/          ← migrations (run against Supabase)
        └── deploy/            ← PM2 + Nginx files
```

```
Browser ──HTTPS──▶ Nginx ──┬─ miamcharitabletrust.com        → static files from /var/www/miam-site
                           └─ admin.miamcharitabletrust.com  → proxy to 127.0.0.1:5000 (Node, PM2)
                                                                   │ writes edits into
                                                                   ▼
                                                    /var/www/miam-site/frontend  (SITE_ROOT)
                                                    Supabase (DATABASE_URL): accounts, history, audit
```

---

## 1. What I need from you before we start

| # | Item | Why | Notes |
|---|---|---|---|
| 1 | **Server type**: VPS (Ubuntu/Debian with root/sudo) or **cPanel** shared hosting with "Setup Node.js App" | The steps differ (§4 vs §5) | VPS is the simpler, recommended path |
| 2 | **SSH access**: host, port, username, and how you log in (key or password) | To run the setup | Keep the password out of chat; you type it in the terminal yourself |
| 3 | **Domains**: the website domain and the admin subdomain (e.g. `admin.miamcharitabletrust.com`) | Nginx + HTTPS | Who manages DNS (GoDaddy, Cloudflare, the host)? |
| 4 | **DNS access**, or someone who can add records | Point both domains at the server | Needed before HTTPS can be issued |
| 5 | **Production Supabase connection string** (F4: client's project) | `DATABASE_URL` | You paste it into `.env` on the server yourself |
| 6 | **Email sender** (F1): SMTP host, user, app password, from-address | Login codes in production | The server refuses to start in production without SMTP |
| 7 | **Allowed sign-ups** (F2): exact emails or `@domain` | `SIGNUP_ALLOWED_EMAILS` | `*` is refused in production |
| 8 | **Who becomes super admin** on the production database | `npm run user:super-admin` | Usually the client's email |
| 9 | **Backups the host offers** (snapshots? how often? kept how long?) | C5 | Some VPS plans charge extra for snapshots |

F1–F4 aren't part of this plan, but values 5–8 are needed for the server's `.env`. If any aren't ready, the server can still be set up and tested with temporary values (§7).

---

## 2. Order of work

```
DNS records ──▶ server packages ──▶ upload files ──▶ user + permissions ──▶ .env (C1)
    ──▶ npm install + migrate ──▶ PM2 ──▶ Nginx ──▶ HTTPS ──▶ super admin ──▶ checks ──▶ backups (C5)
```

Start the DNS change first: it can take minutes to hours to propagate, and HTTPS (Let's Encrypt) only works once both domains point at the server.

---

## 3. DNS

Add or confirm these records at the DNS provider:

| Type | Name | Value |
|---|---|---|
| A | `@` (miamcharitabletrust.com) | server IP |
| A | `www` | server IP (or a CNAME to `@`) |
| A | `admin` | server IP |

Check from your PC: `nslookup admin.miamcharitabletrust.com` shows the server IP.

---

## 4. Setup on a VPS (Ubuntu / Debian), recommended

### 4.1 Packages (C4)
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -     # Node.js 20 LTS (or 22)
sudo apt install -y nodejs nginx certbot python3-certbot-nginx rsync
sudo npm install -g pm2
node -v && nginx -v && pm2 -v
```
Firewall: allow only SSH, HTTP and HTTPS. Port 5000 stays closed; Nginx reaches it locally.
```bash
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

### 4.2 Upload the files (C4)
The website is about **650 MB**, mostly images and videos, so upload it with `rsync`, which resumes if interrupted, rather than drag-and-drop.

From the repo folder on your PC (Git Bash):
```bash
# website: root index.html + frontend/ (without dev leftovers)
rsync -avz --progress --exclude ".env" --exclude ".DS_Store" --exclude "*.py" \
  index.html frontend  USER@SERVER:/tmp/miam-site/

# admin panel: no node_modules, no local .env
rsync -avz --progress --exclude "node_modules" --exclude ".env" \
  admin-panel/  USER@SERVER:/tmp/miam-admin/
```
On the server:
```bash
sudo mkdir -p /var/www/miam-site /var/www/miam-admin
sudo rsync -a /tmp/miam-site/  /var/www/miam-site/
sudo rsync -a /tmp/miam-admin/ /var/www/miam-admin/
```
**Upload the website from the latest committed version**, i.e. after `git pull` and with the admin's local test edits reverted. From go-live on, the server copy is the master.

### 4.3 User and permissions (C4)
The backend runs as its own system user, `miam`. It may write only to the site's `frontend/` folder.
```bash
sudo adduser --system --group --home /var/www/miam-admin miam
sudo chown -R miam:miam /var/www/miam-admin
sudo chown -R miam:www-data /var/www/miam-site
sudo find /var/www/miam-site -type d -exec chmod 755 {} \;
sudo find /var/www/miam-site -type f -exec chmod 644 {} \;
sudo mkdir -p /var/log/miam-admin && sudo chown miam:miam /var/log/miam-admin
```
- `miam` owns the site files, so saves (atomic rename) work.
- Nginx (`www-data`) only needs read access, which 755/644 gives.

### 4.4 `.env` (C1)
Create `/var/www/miam-admin/backend/.env` (owner `miam`, `chmod 600`):
```
NODE_ENV=production
PORT=5000

SITE_ROOT=/var/www/miam-site/frontend
SITE_URL=https://miamcharitabletrust.com

DATABASE_URL=<production Supabase session-pooler URL>
JWT_SECRET=<new: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
SIGNUP_ALLOWED_EMAILS=<emails or @domain>

MAIL_TRANSPORT=smtp
SMTP_HOST=<…>
SMTP_PORT=587
SMTP_USER=<…>
SMTP_PASS=<…>
MAIL_FROM="Mïam Admin <no-reply@miamcharitabletrust.com>"
```
What C1 changes compared with development:
- **`SITE_ROOT`** points at the separate website folder instead of the repo's `../../frontend`.
- **`SITE_URL`** makes the backend stop serving the site at `/frontend`. The CSP then allows images and previews from the real domain, and the editor's "Open live page" links and thumbnails use it (via `/auth/me` → `siteUrl`).

Optional values, which have sensible defaults: `SESSION_IDLE_MINUTES` (30), `SESSION_MAX_HOURS` (12), `BACKUP_KEEP` (2), `AUDIT_RETENTION_DAYS` (15).

### 4.5 Install, migrate, start (C4)
```bash
sudo -u miam bash -c 'cd /var/www/miam-admin/backend && npm ci --omit=dev && npm run db:migrate && npm run db:status'
sudo -u miam pm2 start /var/www/miam-admin/deploy/ecosystem.config.cjs
sudo -u miam pm2 save
sudo env PATH=$PATH pm2 startup systemd -u miam --hp /var/www/miam-admin   # starts after a reboot
```
Check with `sudo -u miam pm2 logs miam-admin`. Expected:
- "Database connected, schema up to date"
- "Admin API on http://localhost:5000"
- **no** "SITE_ROOT is missing or not writable" warning

### 4.6 Nginx + HTTPS (C4)
```bash
sudo cp /var/www/miam-admin/deploy/nginx.conf.example /etc/nginx/sites-available/miam
sudo nano /etc/nginx/sites-available/miam          # set the real domains
sudo ln -s /etc/nginx/sites-available/miam /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d miamcharitabletrust.com -d www.miamcharitabletrust.com -d admin.miamcharitabletrust.com
```
Certbot adds the HTTPS blocks and the http→https redirect, and renews automatically (check: `sudo certbot renew --dry-run`).

What the Nginx file does:
- Website: static files, short cache for `.html` (so edits show up quickly), longer cache for images and CSS, dotfiles blocked (e.g. `frontend/.env`).
- Admin: everything proxied to Node, with the `X-Forwarded-*` headers the backend relies on (it trusts one proxy in production, for client IPs and the `Secure` cookie).

### 4.7 Super admin
1. Open `https://admin.miamcharitabletrust.com/admin/` and sign up with the super admin's email. The code arrives by email.
2. On the server:
   ```bash
   sudo -u miam bash -c 'cd /var/www/miam-admin/backend && npm run user:super-admin -- their@email.com'
   ```
3. Log in. The **Access Requests** icon appears in the topbar.

---

## 5. Alternative: cPanel with "Setup Node.js App"

Use this only if a VPS isn't available. Differences from §4:

| Step | cPanel way |
|---|---|
| Folders | Website files into `public_html/` (or the domain's document root). The admin panel goes **outside** `public_html`, e.g. `~/miam-admin/`. |
| Node app | cPanel → *Setup Node.js App*: Node 20, application root `miam-admin/backend`, startup file `server.js`, app URL the `admin.` subdomain. Environment variables are entered in that screen (or in `.env`). |
| Start / restart | the *Restart* button in that screen; no PM2 (cPanel uses Passenger) |
| Install | the *Run NPM Install* button, then `npm run db:migrate` from cPanel's *Terminal* |
| HTTPS | cPanel *SSL/TLS Status* → AutoSSL for both domains |
| `SITE_ROOT` | the absolute path of `public_html/frontend`, e.g. `/home/USER/public_html/frontend` |
| Nginx file | not used: cPanel's Apache serves the website |

**Check before choosing cPanel:**
- Passenger can run more than one process. The backend's save lock is in memory, so the app must run as **one** instance; ask the host or set it in the app settings.
- Outgoing SMTP on port 587 must be allowed.
- The Node app's user must be able to write to `public_html/frontend`.

---

## 6. Backups (C5)

After go-live, the server copy of `/var/www/miam-site` is the **only** up-to-date copy of the website. The admin's history in Supabase keeps only the last 2 versions per file, which isn't a backup of the site.

| Layer | What | How often | Kept |
|---|---|---|---|
| 1. Host snapshots | whole server disk | daily (host setting) | 7 days or more |
| 2. Off-server copy of the site | `/var/www/miam-site` → another machine or cloud storage | daily, via cron | 14 days |
| 3. Database | Supabase's own backups (daily on paid plans) | automatic | per plan |

**Layer 1:** turn on automatic snapshots in the host's panel (DigitalOcean / Hostinger / AWS Lightsail all offer it; usually a small extra cost).

**Layer 2:** a nightly copy. Only changed files are transferred, so after the first full copy it's small.
```bash
# /etc/cron.d/miam-site-backup — 02:30 every night, as root
30 2 * * * root tar -czf /var/backups/miam-site-$(date +\%F).tar.gz --exclude='miam-site/frontend/assets/video' -C /var/www miam-site && find /var/backups -name 'miam-site-*.tar.gz' -mtime +14 -delete
```
- Videos (about 190 MB) never change through the admin, so they're excluded from the nightly copy and covered by snapshots.
- To get copies **off** the server as well, add one of: `rclone copy /var/backups remote:miam-backups` (Google Drive, S3, Backblaze), or a weekly `rsync` to your own PC.

**Restore test (do once after setup):** extract the newest archive into `/tmp`, compare one edited component with the live file, and delete the test folder.

---

## 7. Checks after setup

| Check | Expected |
|---|---|
| `curl https://admin.miamcharitabletrust.com/api/v1/health` | `"status":"ok","database":"ok"` |
| `https://miamcharitabletrust.com` | website loads, images OK, no mixed-content warnings |
| `https://miamcharitabletrust.com/frontend/.env` | 403 / 404 |
| Login with email code | code arrives; logged in; cookie is `Secure` |
| Edit one text on a harmless section → open "Open live page" | change visible on the website |
| History → Restore that change | website back to the original |
| `sudo reboot`, then health check | backend comes back on its own (PM2 startup) |
| `sudo -u miam pm2 logs` | no `SITE_ROOT … not writable`, no repeated errors |
| `sudo certbot renew --dry-run` | succeeds |
| Backup cron ran (next morning) | a new `/var/backups/miam-site-*.tar.gz` |

**If values for F1–F4 aren't ready yet:** for a first test you can run with the development Supabase project and the personal Gmail sender. Switch to the client's values before announcing go-live, then run `db:migrate` and set the super admin again on the new project.

---

## 8. Updating later

- **Admin panel code:** upload the new `admin-panel/` (without `node_modules` and `.env`), then:
  ```bash
  sudo -u miam bash -c 'cd /var/www/miam-admin/backend && npm ci --omit=dev && npm run db:migrate'
  sudo -u miam pm2 restart miam-admin
  ```
- **Website:** do **not** re-upload `frontend/` from git; that would undo edits made in the admin. For a structural change to a page (a new section, a new component), download the current file from the server first, change it, and upload just that file.

---

## 9. Rollback

| Problem | Do |
|---|---|
| Backend won't start | `pm2 logs miam-admin`: usually a `.env` value (the error names it) or `db:migrate` not run. The website keeps working; only the admin is down. |
| A bad edit went live | Admin → section → **History → Restore**. |
| Many files damaged | Restore `/var/www/miam-site/frontend` from the newest `/var/backups/miam-site-*.tar.gz`, or from a host snapshot. |
| New admin code broke something | Put the previous `admin-panel/` back, `npm ci`, `pm2 restart`. (Migrations only add things, so the old code still runs.) |

---

## 10. Checklist for the setup session

- [ ] §1 answers collected (server type, SSH, domains, DNS, Supabase, SMTP, sign-up list, super admin, backup options)
- [ ] §3 DNS records point at the server
- [ ] §4.1 packages + firewall
- [ ] §4.2 files uploaded (website from the latest commit)
- [ ] §4.3 `miam` user + permissions
- [ ] §4.4 `.env` with `SITE_ROOT` / `SITE_URL` → **C1**
- [ ] §4.5 `npm ci`, `db:migrate`, PM2 running and starting on boot
- [ ] §4.6 Nginx + HTTPS → **C4**
- [ ] §4.7 super admin set
- [ ] §6 snapshots on + nightly copy + restore test → **C5**
- [ ] §7 all checks pass
- [ ] Tick C1, C4, C5 in `pending-fixes.md`
