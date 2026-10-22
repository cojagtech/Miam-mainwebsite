# Pending Fixes & Changes

Everything still to do on the admin panel, collected from:

- the review of commits `40bebc1` (sidebar UI) and `8c8728c` (content editor + `data-cms` tagging), on 2026-10-19
- the hosting decision (same server, separate folders)
- go-live setup

**Status 2026-10-22:** all code fixes are done except the ones skipped on request: D3, F1–F5 (go-live setup) and G1–G5 (all of G1–G5 were done afterwards). The server items C1, C4 and C5 are prepared in `deploy/README.md` and need doing on the server. The checklist at the bottom is the source of truth.

**Priority**
- **P0**: damages or blocks the live site; fix first.
- **P1**: must be done before go-live.
- **P2**: clean-up; do when convenient.

Each item has an ID (e.g. `A1`) so commits can refer to it: `fix(admin): A2 send only changed fields`.

---

## Summary

| ID | Item | Priority | Area |
|---|---|---|---|
| A1 | ~~Restore the homepage hero~~ ✅ done | P0 | Website |
| B1 | Editor sends every field on save ✅ | P0 | Admin frontend |
| B2 | Saving strips classes/styles inside rich-text fields ✅ | P0 | Backend |
| B3 | `&amp;` double-escaped in text fields ✅ | P0 | Backend + frontend |
| B4 | Fields tagged around icons / SVGs ✅ | P0 | Website tagging |
| B5 | Save uses PUT but CORS only allows PATCH ✅ | P0 | Backend |
| C1 | Point the backend at the website folder (`SITE_ROOT`, `SITE_URL`) | P1 | Hosting |
| C2 | Preview link and thumbnails must use the website's domain ✅ | P1 | Backend + frontend |
| C3 | `/Frontend/` vs `/frontend/` image paths on Linux ✅ | P1 | Website |
| C4 | Server setup: folders, permissions, PM2, Nginx, HTTPS | P1 | Hosting |
| C5 | Backups of the website folder | P1 | Hosting |
| D1 | Backups to Supabase Storage with history ✅ | P1 | Backend |
| D2 | Restore must check the etag ✅ | P1 | Backend |
| D3 | Remove local `admin-panel/backups/` from git | P1 | Repo |
| E1 | Audit log for content changes ✅ | P1 | Backend |
| E2 | Server-side validation of saves ✅ | P1 | Backend |
| F1 | Real email sender (SMTP) | P1 | Go-live |
| F2 | Restrict sign-up | P1 | Go-live |
| F3 | Production `.env` and secrets | P1 | Go-live |
| F4 | Move Supabase project to the client's account | P1 | Go-live |
| F5 | Set the super admin on the server | P1 | Go-live |
| G1 | ~~Remove fake-admin fallback in `main.js`~~ ✅ done | P2 | Admin frontend |
| G2 | Remove duplicate page tree in `pages.api.js` ✅ | P2 | Admin frontend |
| G3 | Image thumbnail `onerror` blocked by CSP ✅ | P2 | Admin frontend |
| G4 | Lock map never cleaned ✅ | P2 | Backend |
| G5 | Controller / dev-script tidy-ups ✅ | P2 | Backend |
| G6 | Merge `connectionProcess.md` into `implementation.md` ✅ | P2 | Docs |
| G7 | Toast renders its message as HTML ✅ | P2 | Admin frontend |

---

## A. Live site

### A1. Restore the homepage hero (P0) ✅ Done 2026-10-19

Restored; the file now matches the original apart from the `data-cms` tags. The single-slot backup was used up by the undo. **Until B1–B4 are fixed, don't save the Home → Hero section again:** its `kicker` field still wraps the icon and would break it the same way.


**Problem:** `frontend/component/index/hero/hero.html` was saved during testing and is broken on the live site:
- test text is visible: **"We {rEMOVE IT) create lasting impact…"**
- the "verified" pill lost its icon class. `<span class="material-icons-outlined" style="font-size:15px">verified</span>` became `<span>verified</span>`, so the word "verified" shows instead of the icon.

**Fix:** a clean copy is in `admin-panel/backups/content/home__hero.previous.html`. Either click **Undo** on Home → Hero Banner in the admin, or copy that file over `hero.html`.

**Done when:** the homepage shows "We create lasting impact…" and the verified icon, and `git diff 40bebc1 -- frontend/component/index/hero/hero.html` shows only added `data-cms` attributes.

---

## B. Content editor bugs

A simulation saved every one of the 1,417 tagged fields with its value unchanged (nothing was written to disk). Results:

| Effect | Fields |
|---|---|
| Rich-text field loses `class` / `style` on inner tags (icons become words, accent colours lost) | **73** |
| Text field contains `&amp;` or another entity, which gets double-escaped | **14** |
| Text field contains an `<svg>` icon, which turns into visible code | **1** |
| File changes even though nothing was edited (mostly whitespace trimming, `<br>` → `<br />`) | 421 |

### B1. Editor sends every field on save (P0)

**Where:** `frontend/js/components/contentModal.js`, save handler (~line 232).

**Problem:** every field in the section is sent, so every field is rewritten, which triggers B2–B4 on fields the admin never touched.

**Fix:** remember each field's original value. Send only fields whose value changed. Disable *Save* while nothing has changed. Also, in `backend/src/providers/htmlContent.provider.js` → `patchFields()`, skip keys whose new value equals the current value.

### B2. Saving strips classes and styles inside rich-text fields (P0)

**Where:** `backend/src/providers/sanitizer.provider.js` → `sanitizeHtmlContent()`.

**Problem:** every attribute is removed from allowed tags, so `<span class="material-icons-outlined">`, `<span class="accent-blue">` and `<em style="color:…">` lose their meaning.

Examples:
- `aboutUs/accountabilityFirst` → `subtitle`
- `aboutUs/ourStory` → `eyebrow`
- `aboutUs/howWeWork` → `title`
- `aboutUs/brandPromise` → `title`
- `aboutUs/aboutUsHero` → `title`
- `aboutUs/VMPP` → `text-4`

**Fix (pick one):**
- **Safest:** for rich-text fields, let the admin edit only the text and keep the existing tags and attributes exactly as they are.
- Or keep `class` and `style` on tags that already exist, and only allow adding or removing `strong`, `em`, `br`.

### B3. `&amp;` double-escaped in text fields (P0)

**Where:** `htmlContent.extractFields()` returns the raw inner HTML for text fields, and `contentModal.js` shows it as-is.

**Problem:** the admin sees `Give Abandoned &amp; Injured…`. On save, `escapePlainText()` turns `&amp;` into `&amp;amp;`, so the site displays a literal "&amp;".

**Fix:** decode entities when extracting text fields (`&amp;` → `&`, `&nbsp;` → space, etc.), so the admin edits plain text. Keep escaping on save.

### B4. Fields tagged around icons and SVGs (P0)

**Where:** the website's component files (73 rich-text fields + `program/sundayFunday/sundayFundayHero` → `eyebrow` with an `<svg>`).

**Problem:** `data-cms` is on an element that contains an icon as well as text, so editing the text rewrites the icon too.

**Fix:** move `data-cms` onto the text only. Wrap the text in `<span data-cms="…">` if needed, and leave the icon outside the tag.

**Done when (B1–B4):** re-running the simulation leaves every file identical when nothing is changed (whitespace aside), and editing one field changes only that field.

### B5. Save uses PUT but CORS only allows PATCH (P0)

**Where:** `backend/src/config/cors.js` has `methods: ["GET", "POST", "PATCH", "DELETE"]`, but `frontend/js/api/content.api.js` saves with `http.put(...)`.

**Problem:** saving fails when the admin is opened from another port (VS Code Live Server). It works only at `http://localhost:5000/admin/`.

**Fix:** switch the save route (`content.routes.js`) and the client to **PATCH** (matches `implementation.md` §7.3), or add `"PUT"` to the CORS methods.

---

## C. Hosting: same server, separate folders

**Decision (2026-10-19):** the website and the admin panel run on the **same server, in different folders**. The website is uploaded once and after that changed **only through the admin**. Editing works in this setup, because the backend writes into the website's folder. The items below are what's needed to make it work.

```
/var/www/miam-site/      ← website (contains frontend/) → https://miamcharitabletrust.com
/var/www/miam-admin/     ← this admin-panel folder      → https://admin.miamcharitabletrust.com
```

### C1. Point the backend at the website folder (P1)

**Problem:** by default the backend expects the site at `../../frontend`, i.e. the same repo. That isn't true once the folders are split.

**Fix:** in `admin-panel/backend/.env` on the server:

```
SITE_ROOT=/var/www/miam-site/frontend
SITE_URL=https://miamcharitabletrust.com
```

With `SITE_URL` set, the backend stops serving the site at `/frontend` itself. The CSP then allows images and the preview iframe from the `SITE_URL` origin automatically (`src/loaders/express.loader.js`).

**Done when:** `/api/v1/health` is OK and the startup log has no "SITE_ROOT is missing or not writable" warning.

### C2. Preview link and thumbnails must use the website's domain (P1)

**Where:**
- `frontend/js/views/pageEditor.js`: "Open live page" uses `page.previewUrl` (`/frontend/pages/...`)
- `frontend/js/components/contentModal.js`: image thumbnails use the raw `src` (`/frontend/assets/...`)
- `frontend/js/config/config.js`: `SITE_URL` is assumed to be the backend's own address

**Problem:** on separate domains these resolve against `admin.miamcharitabletrust.com`, so the preview link opens the wrong place and thumbnails 404.

**Fix:**
1. Backend: include the site's base URL in API responses. Use `config.siteUrl`, or the backend's own origin when it isn't set. For example, add `siteUrl` to `GET /pages/:pageId` and `GET /content/...`, or add a small `GET /api/v1/config`.
2. Frontend: build `siteUrl + previewUrl` and `siteUrl + src` for site-relative paths (`/frontend/...`). Leave `https://` URLs as they are.
3. Drop the hardcoded `SITE_URL` from `config.js`.

### C3. `/Frontend/` vs `/frontend/` image paths on Linux (P1)

**Problem:** 11 tagged images use `src="/Frontend/..."` and 43 use `/frontend/...`. On Windows both work. On a Linux server, paths are case-sensitive:
- the website itself is fine, because `componentLoader.js` re-points those paths
- the admin's thumbnails (C2) and anything that opens the path directly would 404

**Fix:** change the 11 `/Frontend/` paths in the website's components to `/frontend/` (search `src="/Frontend/`). It's a one-time find/replace; check the pages afterwards.

### C4. Server setup (P1)

1. Upload the website to `/var/www/miam-site/` and the `admin-panel/` folder to `/var/www/miam-admin/`. The admin panel must **not** be inside the website's public folder.
2. The user that runs Node must have **write permission** on `/var/www/miam-site/frontend`, so saves (and image uploads later) work. Read access is enough everywhere else in the website folder.
3. In `/var/www/miam-admin/backend`: `npm ci --omit=dev`, then `npm run db:migrate`, then start with **PM2**: `pm2 start server.js --name miam-admin`, plus `pm2 save` and `pm2 startup`.
4. Nginx (or Apache): `admin.miamcharitabletrust.com` reverse-proxies to `http://127.0.0.1:5000`, with HTTPS (Let's Encrypt). The website domain serves `/var/www/miam-site/` as static files.
5. The backend already trusts one proxy in production (`trust proxy`), and with `NODE_ENV=production` the cookie is `Secure`. HTTPS is required, otherwise login won't stick.
6. Check the server can reach `smtp.gmail.com:587` (some hosts block outgoing mail ports) and Supabase on port 5432.

### C5. Backups of the website folder (P1)

**Problem:** the site isn't redeployed from git, so after go-live the server copy of `/var/www/miam-site` becomes the **only** up-to-date version of the site's content. Supabase undo history (D1) covers single edits, not a lost server.

**Fix:** turn on the host's scheduled server backups for `/var/www/miam-site` (daily). Optionally, also copy the folder off the server now and then.

---

## D. Backups and undo

### D1. Backups to Supabase Storage with history (P1)

**Where:** `backend/src/providers/backup.provider.js`.

**Problem:**
- Backups are written to the server's disk in `admin-panel/backups/content/`.
- The database row stores a made-up path (`backup://page/section/previous.html`).
- The private Supabase bucket `content-backups` (from `database/migrations/0001_init.sql`) is unused.
- Only one undo step is kept per section, and it's deleted after use.
- Database errors are swallowed with `logger.warn`.

**Fix:**
1. Add `@supabase/supabase-js`, and `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` to `.env`. These are server-only; never send them to the frontend.
2. On each save, upload the previous file to `content-backups/<file path>/<ISO time>.html` and **insert** a `content_backups` row (no upsert) with the real `storage_path`, `sha256_before` and `sha256_after`.
3. Keep the last N versions per file and delete older objects and rows.
4. Replace the single *Undo* with a **History** list (who, when, which fields) with *Restore* per entry.
5. If the backup fails, **don't save** the change (return 503). An edit without a backup can't be undone.

### D2. Restore must check the etag (P1)

**Problem:** undo writes the old file back without checking whether someone saved the section since, which silently wipes their change.

**Fix:** restore takes the current `etag` and returns 409 if the file has changed. A restore also creates a backup of the current version first, so a restore can itself be undone.

### D3. Remove local `admin-panel/backups/` from git (P1)

**Fix:** after A1 is done, delete `admin-panel/backups/` from the repo and add `admin-panel/backups/` to the root `.gitignore`. Once D1 is in place nothing writes there any more.

---

## E. Audit and validation

### E1. Audit log for content changes (P1)

**Where:** `backend/src/services/content.service.js`.

**Fix:** after every save and restore, call `auditLogRepository.create()` (as `auth.service.js` does) with:
- `action`: `content.update` or `content.restore`
- `admin`, `ip`, `requestId`
- `details`: `{ pageId, sectionId, file, keys }`

### E2. Server-side validation of saves (P1)

**Where:** `backend/src/validators/content.validator.js` and `content.service.js`.

**Problem:** any object is accepted as `updates`, and `ifMatch` (etag) is optional.

**Fix:**
- Make `ifMatch` **required**, so saving from an outdated copy is always rejected with 409.
- Reject unknown keys (422), meaning anything that isn't a `data-cms` field in that file.
- Per type:
  - text and rich text must be strings, within `data-cms-max` if set
  - image `src` must start with `/frontend/assets/` or `https://`, and `alt` is required
  - background images follow the same rule as `src`
- After patching, re-parse the result and check that all `data-cms` keys are still present before writing.

---

## F. Go-live setup

### F1. Real email sender (P1)

Codes are currently sent from a personal Gmail with an app password. For production, send from a Mïam/client address: a Google Workspace account on the client's domain, or a mail service such as Brevo or Resend with the domain verified. Set `MAIL_TRANSPORT=smtp`, the `SMTP_*` settings and `MAIL_FROM` in the server's `.env`.

### F2. Restrict sign-up (P1)

Since roles were added, a sign-up only creates an *unauthorized* account that the super admin has to approve. But `SIGNUP_ALLOWED_EMAILS=*` still lets anyone create access requests. On the server, set the real admin emails or the client's domain, e.g. `@miamcharitabletrust.com`. The server refuses to start with `*` in production.

### F5. Set the super admin on the server (P1)

**Current database: done 2026-10-19.** `ridamsatkar18@gmail.com` is the super admin; the other 3 accounts are admins. Repeat this only if the client gets a **new** Supabase project (F4 option B), or to hand the role to the client's email. The intended super admin must already have an account. Then, on the server (and on the client's Supabase project after F4), run:

```
npm run user:super-admin -- <email>
```

Only one super admin can exist. Running it with another email moves the role, and the previous one becomes an admin.

### F3. Production `.env` and secrets (P1)

- `NODE_ENV=production`, plus `SITE_ROOT` and `SITE_URL` (C1).
- Generate a **new** `JWT_SECRET` for the server; don't reuse the development one.
- `DATABASE_URL` for the production Supabase project (after F4).
- Never commit `.env`. It's already git-ignored.

### F4. Move the Supabase project to the client's account (P1)

The database currently sits on a personal Supabase account (region `ap-northeast-2`, Seoul). Follow `database/README.md` §4:
- **Option A:** transfer the project to the client's organization. Simplest; data and settings move with it.
- **Option B:** create a new project on the client's account and copy the data.
  - Choose **`ap-south-1` (Mumbai)** if the server and users are in India; each request is noticeably faster than from Seoul.
  - A transfer can't change the region, so Mumbai means Option B.

Afterwards: reset the database password, update `DATABASE_URL`, and remove the personal account from the client's organization.

---

## G. Clean-ups

### G1. Remove fake-admin fallback in `main.js` (P2) ✅ Done 2026-10-19

Done with the roles feature: on a non-401 failure `main.js` now shows "Can't reach the server" with a *Try again* button.


**Where:** `frontend/js/main.js`, lines 12–18. If `requireAdmin()` fails for any reason other than 401 (server down, network), the app continues as a made-up `Admin` user.

**Fix:** remove the fallback and show a "Can't reach the server" message with a *Retry* button.

### G7. Toast renders its message as HTML (P2)

**Where:** `frontend/js/components/toast.js`: `toast.innerHTML = `…${message}…``.

**Problem:** any caller that passes server or user text (e.g. `err.message`) unescaped can inject HTML. Access Requests already escapes its messages; `contentModal.js` and `pageEditor.js` don't.

**Fix:** set the message with `textContent` inside the toast, and drop the per-call escaping.

### G2. Remove duplicate page tree in `pages.api.js` (P2)

**Where:** `frontend/js/api/pages.api.js`: the 400-line `DEFAULT_PAGES_TREE` fallback. It has already drifted from the backend registry; e.g. About Us paths like `component/aboutUs/hero/hero.html` don't exist.

**Fix:** delete it. If the API call fails, show an error instead.

### G3. Image thumbnail `onerror` blocked by CSP (P2)

**Where:** `contentModal.js`: the inline `onerror="…"` handler on the thumbnail. When the admin is served by the backend, the CSP (`script-src-attr 'none'`) blocks it, so the fallback never runs.

**Fix:** use `thumb.addEventListener("error", …)`.

### G4. Lock map never cleaned (P2)

**Where:** `backend/src/providers/lock.provider.js`. `locks.get(key) === currentLock` is never true, because the map stores `previousLock.then(...)`, so entries pile up.

**Fix:** store and compare the same promise, or use `async-mutex`.

### G5. Controller and dev-script tidy-ups (P2)

- `backend/src/controllers/content.controller.js`: use `req.valid.params` / `req.valid.body` (as the auth controller does) instead of `req.valid?.params || req.params`.
- `backend/package.json`: `dev` uses `--watch-path=src`, so changes to `server.js`, `app.js` or `scripts/` don't restart the server. Add those paths or drop the flag.

### G6. Merge `connectionProcess.md` into `implementation.md` (P2)

Move the still-useful parts (tagging conventions, `data-cms` examples) into `implementation.md` §2, then delete `connectionProcess.md`. Once B–E are done, update the Phase 3 checkboxes and the backup design (§6, §7.4) in `implementation.md`.

---

## Checklist

**P0: fix first**
- [x] A1 Restore homepage hero (2026-10-19)
- [x] B1 Send only changed fields (2026-10-22)
- [x] B2 Keep classes/styles inside rich-text fields (2026-10-22)
- [x] B3 Decode entities in text fields (2026-10-22)
- [x] B4 Re-tag fields around icons/SVGs, then re-run the simulation (2026-10-22)
- [x] B5 PUT vs PATCH (2026-10-22)

**P1: before go-live**
- [ ] C1 `SITE_ROOT` / `SITE_URL` on the server — prepared: step-by-step in `deploy/README.md`, do on the server
- [x] C2 Preview link and thumbnails from the site URL (2026-10-22)
- [x] C3 `/Frontend/` → `/frontend/` image paths (2026-10-22)
- [ ] C4 Server setup (folders, permissions, PM2, Nginx, HTTPS) — prepared: step-by-step in `deploy/README.md`, do on the server
- [ ] C5 Scheduled backups of the website folder — prepared: step-by-step in `deploy/README.md`, do on the server
- [x] D1 Version history (stored in the database, not Storage) (2026-10-22)
- [x] D2 Etag-checked restore (2026-10-22)
- [x] D3 `admin-panel/backups/` removed (2026-10-22); nothing writes there any more
- [x] E1 Audit log for content changes (2026-10-22)
- [x] E2 Server-side validation of saves (built with the content engine, though skipped on the list) (2026-10-22)
- [ ] F1 Production email sender
- [ ] F2 Restrict sign-up
- [ ] F3 Production `.env` and new secrets
- [ ] F4 Supabase project to the client's account
- [x] F5 Set the super admin: ridamsatkar18@gmail.com (2026-10-19). Redo on a new project or to hand over to the client.

**P2: clean-ups**
- [x] G1 Fake-admin fallback (2026-10-19)
- [x] G2 Duplicate page tree removed; sidebar and page view show an error with retry (2026-10-22)
- [x] G3 Thumbnail fallback attached in JS (2026-10-22)
- [x] G4 Lock map (rewritten with the content engine, though skipped on the list) (2026-10-22)
- [x] G5 Page route validated, `dev` watches all files (2026-10-22)
- [x] G6 Docs merge (2026-10-22)
- [x] G7 Toast message as text, not HTML (2026-10-22)
