# Local test on XAMPP (production layout)

A rehearsal of the production setup from `server-setup.md` on this PC: **same server, separate folders, two addresses**. Two ports stand in for the two domains, so no hosts-file changes or admin rights are needed.

| | Folder | Open | Served by |
|---|---|---|---|
| Website | `C:\xampp\htdocs\miam-site\` (copy of `index.html` + `frontend\`) | http://localhost:8081 | Apache (static files) |
| Admin panel | `C:\xampp\miam-admin\` (copy of `admin-panel\`) | http://localhost:8082/admin/ | Apache proxy → Node on `127.0.0.1:5050` |

```
Browser ─▶ :8081 (Apache) ─▶ C:\xampp\htdocs\miam-site                      website
Browser ─▶ :8082 (Apache) ─▶ :5050 (Node) ─ edits ─▶ …\miam-site\frontend     admin
```

The admin edits the files in `C:\xampp\htdocs\miam-site\frontend`, just as it will edit `/var/www/miam-site/frontend` on the server. The repo's `frontend\` is not touched.

**Why the admin isn't in `htdocs`:** everything in `htdocs` can be downloaded through Apache, and the admin folder holds `backend\.env` (database password, `JWT_SECRET`, Gmail app password). Node serves the admin pages itself; Apache only forwards :8082 to it.

---

## Start / stop

**Start**
1. **Apache:** XAMPP Control Panel → Apache → *Start*.
2. **Admin backend:** double-click `C:\xampp\miam-admin\start-xampp-admin.bat` and leave the window open. It's ready when it prints `Database connected …` and `Admin API on http://localhost:5050 …`.
3. Open **http://localhost:8082/admin/** and log in. The code arrives by email.

**Stop:** close the `start-xampp-admin.bat` window, then Apache → *Stop*.

**About the addresses:**
- Use **:8082** for the admin. The `5050` in the log is Node's internal port behind Apache; opening it directly skips Apache.
- Use **:8081** for the website, not `localhost/miam-site`. Port 8081 serves the site at the root `/`, like the real domain. Under `/miam-site` some root paths (`/frontend/…`) break: Gallery, Video gallery and Fundraising load their CSS and JS that way.

The backend's log lines are JSON, because this copy is installed without dev tools, like the server. Optional, for readable logs: `cd C:\xampp\miam-admin\backend` then `npm install pino-pretty`.

---

## What was configured

**Apache.** The originals are backed up as `*.bak-miam` next to them.
- `C:\xampp\apache\conf\httpd.conf`: one line uncommented, `LoadModule proxy_http_module modules/mod_proxy_http.so`.
- `C:\xampp\apache\conf\extra\httpd-vhosts.conf`: a block at the end:
  ```apache
  Listen 8081
  Listen 8082

  <VirtualHost *:8081>                              # website at the root of :8081
      DocumentRoot "C:/xampp/htdocs/miam-site"
      ...  .html not cached, dotfiles (.env) denied
  </VirtualHost>

  <VirtualHost *:8082>                              # admin: forwarded to Node
      ProxyPreserveHost On
      ProxyPass        / http://127.0.0.1:5050/
      ProxyPassReverse / http://127.0.0.1:5050/
  </VirtualHost>
  ```

**Admin copy:** `C:\xampp\miam-admin\backend\.env`:
```
NODE_ENV=development     # production mode requires HTTPS, which XAMPP here doesn't have
PORT=5050                # 5000 stays free for the repo's `npm run dev`
SITE_ROOT=C:/xampp/htdocs/miam-site/frontend
SITE_URL=http://localhost:8081
DATABASE_URL, JWT_SECRET, SIGNUP_ALLOWED_EMAILS, SMTP_*   copied from the repo's backend\.env
```
Dependencies were installed with `npm ci --omit=dev`, as on the server.

---

## Things to know

- **Both folders are copies.**
  - Code changes in the repo's `admin-panel\` don't reach the XAMPP admin until you copy them over (below).
  - Edits made through the XAMPP admin exist only in `C:\xampp\htdocs\miam-site`.
- **One shared database.** The repo's dev server (:5000) and the XAMPP admin (:5050) use the same Supabase project: the same accounts, audit log and version history. History is stored by file path, and only 2 versions are kept per file. So saves in one copy can push the other copy's versions out of the History list. **Edit through one of the two at a time.**
- **Login codes are real emails**, sent with the same Gmail settings as the repo.

---

## Update the XAMPP copy from the repo

**Admin code** (keeps its `.env` and start script), from PowerShell:
```powershell
robocopy "C:\Users\HP\Desktop\Github\COJAG\miam\admin-panel" "C:\xampp\miam-admin" /E /XD node_modules deploy /XF .env start-xampp-admin.bat *.md
cd C:\xampp\miam-admin\backend; npm ci --omit=dev
```
Then restart `start-xampp-admin.bat`.

**Website** (this **discards** edits made through the XAMPP admin):
```powershell
robocopy "C:\Users\HP\Desktop\Github\COJAG\miam\frontend" "C:\xampp\htdocs\miam-site\frontend" /E /XF .env .DS_Store *.py
```

---

## Troubleshooting

| You see | Fix |
|---|---|
| Admin shows **503 Service Unavailable** | The backend isn't running. Start `start-xampp-admin.bat`. |
| Apache won't start | A port (80, 8081 or 8082) is in use. The Control Panel's *Netstat* button shows by what (often Skype or IIS on 80). |
| `start-xampp-admin.bat` says **Cannot connect to the database** | Internet or Supabase is unreachable. It retries 4 times; start it again. |
| The `.bat` window closes at once | Run `cd C:\xampp\miam-admin\backend` then `node server.js` in a terminal to see the error. |
| A page works on :8081 but not on `localhost/miam-site` | Expected. Use :8081 (see *About the addresses*). |

---

## Undo the XAMPP setup

1. Close `start-xampp-admin.bat` and stop Apache.
2. Restore the Apache config:
   ```
   copy /Y C:\xampp\apache\conf\httpd.conf.bak-miam C:\xampp\apache\conf\httpd.conf
   copy /Y C:\xampp\apache\conf\extra\httpd-vhosts.conf.bak-miam C:\xampp\apache\conf\extra\httpd-vhosts.conf
   ```
3. Delete `C:\xampp\htdocs\miam-site` and `C:\xampp\miam-admin`.
