# Mïam Admin Panel — Implementation Plan

An admin panel that lets non-developers change the **text and images** on the Mïam Charitable Trust website without touching code.

- **Frontend:** plain HTML / CSS / JavaScript (ES modules, no framework, no build step), the same as the main site.
- **Backend:** Node.js 20+ and Express 5, layered as routes → controllers → services → providers.
- **No database.** Site content stays in the site's HTML files. The admin panel's own data (logins, backups, change log) lives in a few files on disk.
- **Location:** `admin-panel/` at the repo root, next to the public site in `frontend/`.

---

## 1. Scope

**In scope**

1. A login-protected admin panel.
2. A sidebar that mirrors the site navbar: same order, same dropdown groups, and sub-pages nested under their parents.
3. For each page, a list of its sections (hero, about, impact…) and for each section, its editable **text** and **images**.
4. Saving writes the change straight into the site's HTML files, so the public site needs **no runtime change** and stays fully static.
5. Image upload with resizing and compression.
6. A backup before every write and one-click restore.
7. A simple change log of who changed what and when.

**Out of scope**

- Payments, donation forms and donation data.
- Link URLs, the navbar itself, and adding, removing or reordering sections, pages or list items. These stay developer tasks.
- Blog posts (`blogs.json`), since that content is JSON, not HTML.
- Multiple roles and permissions. Every admin can edit everything.

---

## 2. Core decision: how the admin edits a static site

The public site is static HTML fragments loaded by `frontend/js/componentLoader.js`. The content sits directly in files such as `frontend/component/index/hero/hero.html`.

### Chosen approach: tag editable elements and patch them in place

1. **One-time tagging.** Each element the admin should be able to edit gets a `data-cms` attribute in the site's component HTML:

   ```html
   <h1 data-cms="title">Every child deserves a chance</h1>
   <p data-cms="subtitle">We work in <strong>Gadchiroli</strong>…</p>
   <img data-cms="image" src="/frontend/assets/image/heroImg.jpg" alt="Children at school" />
   ```

   The attribute does nothing in the browser, so the site looks and behaves exactly the same.

2. **Read.** The backend parses the file with **parse5**, using source-location info, finds every `[data-cms]` element and returns them as typed fields.
3. **Write.** On save, the backend replaces **only the exact byte ranges** of the changed elements (their inner content, or an image's `src` / `alt`). Everything else in the file stays byte-for-byte identical: formatting, comments, inline scripts. That keeps git diffs small and readable.

**Why not the alternatives**

| Option | Why it was rejected |
|---|---|
| Move all content into JSON and make the site render from it | Means rewriting about 500 component files and their JS. The site would need JS to show any text, which hurts SEO and adds risk. |
| Re-serialise the whole file with cheerio or jsdom | Reformats the entire file on each save, which causes noisy diffs and can break inline scripts. |
| Guess editable elements from position (CSS paths) without tags | Breaks silently as soon as a developer changes the markup. |

`backend/scripts/cmsScan.js` will propose `data-cms` tags for a component (headings, paragraphs, list items, button labels, images) so tagging about 500 files isn't done by hand. A developer reviews the output and applies it with `--write`.

### `data-cms` conventions

| Attribute | Required | Meaning |
|---|---|---|
| `data-cms="<key>"` | yes | Field key, **unique within the file**, camelCase (`title`, `card1Text`, `stat3Value`). |
| `data-cms-type` | no | `text`, `richtext`, `image` or `bgimage`. Normally worked out automatically (below). |
| `data-cms-label` | no | Friendly label shown in the admin, e.g. "Hero headline". If missing, the key is turned into a label. |
| `data-cms-max` | no | Max text length, which the validator enforces. |

### Field types

| Type | Used for | Editable parts | Picked automatically when |
|---|---|---|---|
| `text` | headings, labels, numbers, button text | plain text (HTML is escaped) | the element has only text inside |
| `richtext` | paragraphs that already contain `<strong>`, `<em>` or `<br>` | text plus **only** `strong em b i br`. Anything else is stripped. | the element already contains those tags |
| `image` | `<img>` | `src`, `alt` | the element is an `img` |
| `bgimage` | sections whose picture is set with `style="background-image:url(…)"` | the image URL | must be set by hand |

`richtext` exists only so that editing a paragraph doesn't lose its existing bold text or line breaks. It isn't a general HTML editor.

---

## 3. Architecture

```
┌─────────────────────────────┐        HTTPS / JSON + httpOnly cookie
│  admin-panel/frontend       │ ───────────────────────────────────────┐
│  (static HTML/CSS/JS)       │                                        ▼
│  sidebar · editor · preview │                          ┌───────────────────────────┐
└──────────────┬──────────────┘                          │  admin-panel/backend      │
               │ <iframe> live preview                    │  Express API /api/v1      │
               ▼                                          │                           │
┌─────────────────────────────┐   reads/writes files     │  routes → controllers     │
│  public site  /frontend     │ ◀─────────────────────── │   → services → registry   │
│  (unchanged static site)    │   (sandboxed SITE_ROOT)   │   → providers (fs, parse5,│
└─────────────────────────────┘                          │      sharp, backup, lock) │
                                                         └─────────────┬─────────────┘
                                                                       ▼
                                                     backend/storage/  admins.json, backups/
                                                     backend/logs/     audit.log
```

- **Site content** stays in the site's HTML files, which remain the single source of truth.
- **Admin data** lives in files instead of a database (§6).
- The backend can only write inside `SITE_ROOT`, and only to files listed in the page registry (§5).

---

## 4. Directory structure

`✓` marks folders created now (each holds an `example.*` file so git tracks it). Every other file listed is to be created during implementation.

```
admin-panel/
├── implementation.md
│
├── backend/
│   ├── package.json
│   ├── .env.example                      ✓
│   ├── .gitignore                        ✓
│   ├── .eslintrc.json / .prettierrc
│   ├── jest.config.js
│   ├── server.js                         # loads env, runs loaders, app.listen, graceful shutdown
│   ├── app.js                            # builds and exports the express app (used by tests)
│   │
│   ├── src/
│   │   ├── config/                       ✓
│   │   │   ├── env.js                    # validates process.env with Joi, exports frozen config
│   │   │   ├── cors.js
│   │   │   └── upload.js                 # size limit, allowed image types
│   │   │
│   │   ├── constants/                    ✓
│   │   │   ├── httpStatus.js
│   │   │   ├── messages.js
│   │   │   └── fieldTypes.js
│   │   │
│   │   ├── loaders/                      ✓
│   │   │   ├── index.js                  # runs loaders in order
│   │   │   ├── storage.loader.js         # checks SITE_ROOT is writable, creates storage/ and logs/
│   │   │   └── express.loader.js         # helmet, cors, cookies, json, compression, logging, routes, errors
│   │   │
│   │   ├── routes/                       ✓
│   │   │   ├── index.js                  # mounts everything under /api/v1
│   │   │   ├── health.routes.js
│   │   │   ├── auth.routes.js
│   │   │   ├── pages.routes.js
│   │   │   ├── content.routes.js
│   │   │   ├── media.routes.js
│   │   │   └── history.routes.js
│   │   │
│   │   ├── controllers/                  ✓   one per route file
│   │   │
│   │   ├── services/                     ✓
│   │   │   ├── auth.service.js           # check email + password, issue the login cookie
│   │   │   ├── token.service.js          # sign and verify the JWT
│   │   │   ├── page.service.js           # registry → sidebar tree, page details
│   │   │   ├── content.service.js        # read fields, validate, save (the save pipeline, §7.4)
│   │   │   ├── media.service.js          # upload, process, list
│   │   │   └── history.service.js        # list backups, compare, restore
│   │   │
│   │   ├── middlewares/                  ✓
│   │   │   ├── requestId.middleware.js   # x-request-id on every request and log line
│   │   │   ├── auth.middleware.js        # verify the login cookie → req.admin
│   │   │   ├── originCheck.middleware.js # changing requests must come from CORS_ORIGIN
│   │   │   ├── validate.middleware.js    # validate({ body, params, query }) with Joi
│   │   │   ├── upload.middleware.js      # multer memory storage + size and type limits
│   │   │   ├── rateLimit.middleware.js   # strict limit on /auth/login, general limit on /api
│   │   │   ├── notFound.middleware.js
│   │   │   └── error.middleware.js       # ApiError → JSON, hides stack in production
│   │   │
│   │   ├── validators/                   ✓
│   │   │   ├── common.validator.js       # page and section ids
│   │   │   ├── auth.validator.js
│   │   │   ├── content.validator.js      # checks values against each field's type
│   │   │   └── media.validator.js
│   │   │
│   │   ├── providers/                    ✓
│   │   │   ├── siteFs.provider.js        # safeResolve(), read/write inside SITE_ROOT only, atomic write
│   │   │   ├── htmlContent.provider.js   # parse5: extractFields(html), patchFields(html, changes)
│   │   │   ├── sanitizer.provider.js     # allow-list for richtext
│   │   │   ├── image.provider.js         # sharp: resize to max 1920px, re-encode
│   │   │   ├── backup.provider.js        # copy a file into storage/backups before write, prune old ones
│   │   │   ├── lock.provider.js          # per-file mutex so two saves to one file run in turn
│   │   │   ├── admins.provider.js        # read storage/admins.json
│   │   │   └── auditLog.provider.js      # append to logs/audit.log, read recent entries
│   │   │
│   │   ├── registry/                     ✓
│   │   │   └── pages.registry.js         # sidebar tree + page → section → file mapping (§5)
│   │   │
│   │   └── utils/                        ✓
│   │       ├── ApiError.js
│   │       ├── ApiResponse.js
│   │       ├── asyncHandler.js
│   │       ├── logger.js                 # pino (pino-pretty in dev)
│   │       ├── hash.js                   # sha256 of file content → ETag
│   │       ├── paths.js
│   │       └── slugify.js
│   │
│   ├── scripts/                          ✓
│   │   ├── createAdmin.js                # add an admin or reset a password in storage/admins.json
│   │   ├── buildRegistry.js              # draft registry entries from header.html + loadComponent calls
│   │   ├── cmsScan.js                    # propose data-cms tags; --write to apply
│   │   └── cmsVerify.js                  # check registry files exist and data-cms keys are unique
│   │
│   ├── storage/                          # runtime only, git-ignored
│   │   ├── admins.json
│   │   ├── backups/
│   │   └── tmp/
│   ├── logs/                             # runtime only, git-ignored
│   │   ├── app.log
│   │   └── audit.log
│   │
│   └── tests/
│       ├── unit/                         ✓
│       ├── integration/                  ✓
│       └── fixtures/                     ✓   sample component HTML for tests
│
└── frontend/
    ├── index.html                        # redirects to pages/login.html or pages/app.html
    ├── pages/                            ✓
    │   ├── login.html
    │   └── app.html                      # shell: topbar + sidebar + <main id="view">
    │
    ├── components/                       ✓   HTML fragments
    │   ├── sidebar.html
    │   ├── topbar.html
    │   ├── section-card.html
    │   ├── field-text.html
    │   ├── field-richtext.html
    │   ├── field-image.html
    │   ├── modal-confirm.html
    │   └── toast.html
    │
    ├── css/                              ✓
    │   ├── tokens.css                    # colours, spacing, fonts (Lora / DM Sans, #fdf8f0)
    │   ├── base.css
    │   ├── layout.css                    # sidebar + topbar + content grid, responsive
    │   ├── components.css
    │   ├── editor.css
    │   └── login.css
    │
    ├── js/
    │   ├── main.js                       # entry for app.html
    │   ├── login.js                      # entry for login.html
    │   ├── config/                       ✓   config.js (API_BASE, SITE_URL)
    │   ├── core/                         ✓   router.js, store.js, authGuard.js, componentLoader.js, events.js
    │   ├── api/                          ✓   http.js, auth, pages, content, media, history
    │   ├── services/                     ✓   session, draft (unsaved changes), preview
    │   ├── components/                   ✓   sidebar.js, topbar.js, fields/{text,richtext,image}.js, imagePicker.js, modal.js, toast.js
    │   ├── views/                        ✓   dashboard, pageEditor, history, notFound
    │   └── utils/                        ✓   dom.js, escapeHtml.js, debounce.js, format.js
    │
    └── assets/
        ├── images/                       ✓   admin logo etc.
        └── icons/                        ✓
```

**Rules for each layer**

| Layer | May use | Must not |
|---|---|---|
| routes | middlewares, controllers | contain logic |
| controllers | services, `ApiResponse` | touch the file system or contain business rules |
| services | registry, providers, other services | read `req` or `res` |
| providers | Node libraries (fs, parse5, sharp) | know about HTTP |

Because every file access goes through a provider, moving admin data into a database later only means swapping `admins.provider`, `auditLog.provider` and the history part of `backup.provider`. Services stay unchanged.

---

## 5. Sidebar and page registry

The registry is a list of every page and the site files it's built from. It serves three purposes:

1. **Builds the sidebar:** navbar order, dropdown groups, nested sub-pages, labels and icons.
2. **Links each page to its files.** Each site page is a shell plus 10–15 component files loaded at runtime. The registry records which file is behind each section.
3. **Acts as the allow-list.** The backend only writes to files listed here.

`scripts/buildRegistry.js` drafts it by reading the navbar in `frontend/layout/header/header.html` and the `loadComponent(...)` calls in each page. A developer then reviews and commits `pages.registry.js`.

The sidebar is served by `GET /api/v1/pages/tree`:

```
▸ Site-wide
    Header (logo, navbar text)      layout/header/header.html
    Footer                          layout/footer/footer.html
    "Make a difference today" CTA   common/makeDifferenceToday/…
  Home                              pages/index
  About Us                          pages/aboutUs
▾ Programs
  ▾ Environment                     pages/program/environment
      Human–Animal Coexistence      …/environment/HumanAnimal
      Green Gadchiroli              …/environment/greenGadchiroli
      Har Angan Fal Ka Ped          …/environment/harAnganFalKaPed
  ▾ Women Empowerment & Livelihoods …/womenEmpowermentAndLivelihood
      Skill Development & Livelihood …/skillDevelopmentLivelihood
  ▾ Child Education & Youth Dev.    …/educationYouthDevelopment
    ▾ Career Academy                …/careerAcademy
        Library                     …/careerAcademy/library
        Mïam Academy                …/careerAcademy/miamAcademy
      Sponsorship                   …/sponsorship
    ▾ Zilla Parishad                …/zillaParishad
        Promise to Childhood        …/zillaParishad/promiseToChildhood
        Sunday Funday               …/zillaParishad/sundayFunday
    Community                       pages/program/community
    Animal Welfare                  pages/program/animalWelfare
    Awareness                       pages/program/awareness
    Donate Us                       pages/donation          (text and images only)
  Impact                            pages/impact
▾ Get Involved
    Fundraising                     pages/fundraising
    Partnerships                    pages/partnership
    Volunteer                       (no page yet)
    Support Entrepreneurship        (no page yet)
▾ Media
    Photo Gallery                   pages/gallery
    Video Gallery                   pages/videogallery
    News & Updates                  pages/news
    Publications & Downloads        (no page yet)
    Blogs                           (not editable here: content is JSON)
▾ Contact Us
    Contact Information / Get In Touch / Office Locations   (anchors, edited under Footer)
  Donate Now (button)               pages/donationHeader    (text and images only)
▸ Campaigns (not in navbar)
    Gaushala                        pages/campaign1/gaushala
    Campaign 2                      pages/campaign2
──────────
  Change history
```

Navbar entries with no editable page behind them appear greyed out with a short note, so the sidebar still matches the navbar exactly.

**Registry entry format**

```js
{
  id: "education-career-academy",
  label: "Career Academy",
  icon: "school",                                   // Material Icons Outlined name, same as the navbar
  page: "pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
  previewUrl: "/frontend/pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
  sections: [
    { id: "hero", label: "Hero", file: "component/program/careerAcademy/hero/hero.html" },
    // … in the same order as the placeholders in the page
  ],
  children: [ /* nested pages */ ],
}
```

`cmsVerify.js` fails if a listed file is missing or if a `data-cms` key is repeated within a file.

---

## 6. Admin data without a database

| Need | Where it lives | Format |
|---|---|---|
| Admin logins | `storage/admins.json` | `[{ "email": "…", "name": "…", "passwordHash": "<bcrypt>" }]`, managed only by `npm run admin:create`. There is no sign-up page. |
| Undo / restore | `storage/backups/<file-path-slug>/<ISO-time>__<admin>.html` | an exact copy of the file before each save. The last `BACKUP_KEEP` copies per file are kept. |
| Change log | `logs/audit.log` | one JSON line per action: `{ time, admin, action, page, section, keys, file, ip, requestId }` |
| Login session | signed JWT in an httpOnly cookie | expires after `JWT_EXPIRES_IN` (default 8h). There are no refresh tokens. |

The whole `storage/` and `logs/` folders are git-ignored and should be included in the server's normal backups.

---

## 7. Backend design

### 7.1 Response format

```jsonc
// success
{ "success": true, "statusCode": 200, "message": "OK", "data": { … } }
// error
{ "success": false, "statusCode": 422, "message": "Validation failed",
  "errors": [{ "path": "changes.title", "message": "Max 120 characters" }], "requestId": "…" }
```

`ApiError(statusCode, message, errors?)` is thrown anywhere and turned into JSON by `error.middleware.js`. Errors from Joi, JWT and multer are mapped to 400, 401, 413 or 422.

### 7.2 Middleware order (`express.loader.js`)

1. `requestId`
2. pino-http logger
3. `helmet`
4. `cors` (only `CORS_ORIGIN`, with credentials)
5. `compression`
6. `cookie-parser`
7. `express.json({ limit: "1mb" })`
8. general rate limit
9. `/api/v1` router (per route: `authenticate`, `originCheck`, `validate`, `upload`)
10. `notFound`
11. `error`

### 7.3 API endpoints (`/api/v1`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | public | liveness, plus whether SITE_ROOT is readable and writable |
| POST | `/auth/login` | public, rate limited | email + password → sets the login cookie |
| POST | `/auth/logout` | logged in | clears the cookie |
| GET | `/auth/me` | logged in | current admin |
| GET | `/pages/tree` | logged in | sidebar tree |
| GET | `/pages/:pageId` | logged in | page details + sections + preview URL |
| GET | `/content/:pageId/:sectionId` | logged in | fields of one section + `etag` |
| PATCH | `/content/:pageId/:sectionId` | logged in | `{ etag, changes: { key: value } }` → save (§7.4) |
| POST | `/media` | logged in | image upload → `{ url, width, height, size }` |
| GET | `/media?folder=` | logged in | browse existing site images and uploads |
| GET | `/history?page=&section=` | logged in | backups for a page or section, newest first, with who changed it |
| GET | `/history/:backupId/diff` | logged in | before/after of the changed fields |
| POST | `/history/:backupId/restore` | logged in | restore a backup (this also backs up the current version first) |
| GET | `/history/log?limit=` | logged in | recent entries from `audit.log` for the dashboard |

### 7.4 Save pipeline (`content.service.save`)

1. Look up `pageId` and `sectionId` in the registry and get the file. Return 404 if they're not in the registry.
2. Use `siteFs.safeResolve(file)`, which refuses absolute paths, `..`, symlinks that lead outside SITE_ROOT, and anything that isn't `.html`.
3. Take the per-file lock (`lock.provider`).
4. Read the file and compute its sha256. If it differs from the `etag` the client sent, return **409 Conflict** ("This section was changed by someone else, reload").
5. Run `htmlContent.extractFields`. Every key in `changes` must exist, and each value must match its field type (`content.validator`): text length, image path only under `/frontend/assets/`, alt text required.
6. Clean richtext with `sanitizer.provider`.
7. Back up the file (`backup.provider`).
8. Run `htmlContent.patchFields`, which splices only the changed ranges.
9. Re-parse the result as a safety check: all keys must still be present.
10. Write atomically: write to `file.tmp`, then rename it over the original.
11. Append to `audit.log` and release the lock.
12. Return the new fields and the new `etag`.

### 7.5 Security checklist

- Passwords are bcrypt hashes in `admins.json`. Login has a strict rate limit (5 tries per 15 min per IP + email).
- The JWT goes in an **httpOnly, Secure, SameSite=Strict** cookie, never in `localStorage`. Requests that change data also need a matching `Origin` header (`originCheck`).
- CORS allows only the admin frontend's origin. `helmet` defaults are on.
- **Path sandbox:** only files in the registry are writable, and every path goes through `safeResolve`.
- Uploads: file type checked from the file's magic bytes (`file-type`), not its extension. Max `UPLOAD_MAX_MB`. Re-encoding with sharp removes metadata and anything embedded. File names are generated (`<slug>-<shortHash>.<ext>`), never taken from the user.
- Text is escaped and richtext is limited to `strong em b i br`, both on the server.
- Joi validation on every input. Unknown keys are rejected.
- No secrets in the repo, only `.env.example`.

---

## 8. Images

- Uploads go to `frontend/assets/uploads/<pageId>/<slug>-<hash>.<ext>`. Existing image files are **never overwritten**: a new upload gets a new name, which avoids stale browser caches and keeps old backups restorable.
- Processing: images larger than 1920px are scaled down to fit. JPEG uses quality 80 (mozjpeg) and PNG stays PNG (for logos). The same rules as `assets/image/compressimages.py`.
- The image field offers three choices: upload new, pick an image already on the site (browse `assets/image/` and `assets/uploads/`), or keep the current one. Alt text is required.
- Old images are not deleted automatically, so they stay available for restore.

---

## 9. Admin frontend

### 9.1 Shell and routing

- `pages/login.html`: a standalone login form. On success it redirects to `app.html`.
- `pages/app.html`: topbar (logo, page search, admin name, logout), sidebar and `<main id="view">`.
- Hash router (`core/router.js`):

  | Route | View |
  |---|---|
  | `#/dashboard` | recent changes from the log, quick links |
  | `#/pages/:pageId` | page editor |
  | `#/pages/:pageId/:sectionId` | page editor with that section open |
  | `#/history` | all backups, filter by page, restore |

- `core/authGuard.js` calls `/auth/me` on load. `api/http.js` sends the admin to the login page on any 401.

### 9.2 Sidebar behaviour

- Built from `/pages/tree`, nested as deep as the tree goes. Groups expand and collapse with a chevron, the same way navbar dropdowns do.
- The active item is highlighted and its parent groups open automatically from the current route.
- Which groups are open is remembered in `localStorage` (a convenience only).
- A filter box at the top searches page labels and keeps their parents visible.
- On mobile (< 900px) the sidebar slides in from the left as a drawer with a hamburger button in the topbar.
- Keyboard: Up/Down to move, Right/Left to open/close groups, Enter to open a page. Uses `aria-expanded` and `role="tree"`.

### 9.3 Page editor

```
┌ Topbar ─────────────────────────────────────────────────────────────────┐
├ Sidebar ─┬ Programs › Environment ───────────── [Open live page ↗] ─────┤
│          │ ┌ Sections ──────────┐ ┌ Live preview (iframe) ─────────────┐ │
│          │ │ ▾ Hero             │ │                                    │ │
│          │ │   Headline  [____] │ │   (the real site page, scrolled to │ │
│          │ │   Subtitle  [____] │ │    the section being edited)       │ │
│          │ │   Image  [🖼 swap] │ │                                    │ │
│          │ │ ▸ Our approach     │ │                                    │ │
│          │ │ ▸ Impact numbers   │ │                                    │ │
│          │ └────────────────────┘ └────────────────────────────────────┘ │
│          │            [Discard]  [Save section]   ● 2 unsaved changes      │
└──────────┴──────────────────────────────────────────────────────────────────┘
```

- Sections are an accordion in page order, and each loads its fields when opened.
- Field components in `js/components/fields/`:
  - **text:** input or textarea with a character counter
  - **richtext:** textarea with Bold, Italic and Line break buttons only
  - **image:** thumbnail, Replace button (upload or pick existing), alt text, size info
- Each section is saved on its own. The frontend sends only the changed keys plus the `etag`.
- `draft.service` tracks unsaved changes and warns before leaving the page or closing the tab.
- The preview iframe loads `SITE_URL + previewUrl` and reloads after each save.
- A 409 conflict shows a dialog: **Reload** (discard my changes) or **Copy my text** first.

### 9.4 Look and feel

The admin reuses the site's look: Lora for headings, DM Sans for body text, Material Icons Outlined and the cream `#fdf8f0` background. All values are defined once in `tokens.css`.

---

## 10. Configuration

`backend/.env.example` lists every variable. `config/env.js` validates them with Joi at startup and stops the server with a clear message if any are missing.

| Variable | Notes |
|---|---|
| `SITE_ROOT` | **absolute** path to the site's `frontend/` folder. The backend can't write anywhere outside it. |
| `SITE_URL` | used for the preview iframe and "Open live page" |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | login cookie signing and lifetime |
| `CORS_ORIGIN` | admin frontend origin |
| `UPLOAD_MAX_MB`, `BACKUP_KEEP`, `LOG_LEVEL` | tunables |

Frontend settings live in `frontend/js/config/config.js` (`API_BASE`, `SITE_URL`).

---

## 11. Dependencies

| Purpose | Package |
|---|---|
| server | `express@5`, `helmet`, `cors`, `compression`, `cookie-parser` |
| auth | `jsonwebtoken`, `bcrypt` |
| validation | `joi` |
| HTML | `parse5` (with `sourceCodeLocationInfo`), `sanitize-html` |
| images | `multer`, `sharp`, `file-type` |
| safety | `express-rate-limit`, `async-mutex` (per-file lock) |
| logging | `pino`, `pino-http`, `pino-pretty` (dev) |
| config | `dotenv` |
| dev | `nodemon`, `eslint`, `prettier`, `jest`, `supertest` |

Module format: **ES modules** (`"type": "module"`), Node 20 LTS or newer.

**npm scripts:** `dev` (nodemon), `start`, `test`, `test:watch`, `lint`, `format`, `admin:create`, `registry:build`, `cms:scan`, `cms:verify`.

---

## 12. Running and deploying

**Local**

1. Run the public site through XAMPP (or any static server) at `http://localhost/miam`.
2. In `admin-panel/backend`: `cp .env.example .env`, set `SITE_ROOT` to the absolute path of `miam/frontend`, then run `npm i`, `npm run admin:create` and `npm run dev`.
3. Serve `admin-panel/frontend` with Live Server (port 5500) or from the backend itself (below).

**Production**

- The backend must run **on the same server as the site files**, since it writes to them directly. That needs a VPS or a cPanel host with Node.js support. Run it under PM2, behind Nginx/Apache with HTTPS.
- The backend also serves `admin-panel/frontend` as static files at `/admin`, so the frontend and API share one origin. This keeps cookie handling simple.
- `admin-panel/` must **not** be inside the public web root.
- **Git:** changes made through the admin land in the server's copy of the site. The team should either commit those regularly or treat the server as the source of truth, so a later deploy from git doesn't overwrite them.

---

## 13. Testing

- **Unit:** `htmlContent.provider` is the most important. Cases: extracting each field type; patching leaves every other byte unchanged (compare snapshots); entities, `<br>`, nested inline tags, CRLF files, UTF-8 (`Mïam`, `₹`, Marathi/Hindi text). Also `safeResolve` (traversal attempts), validators, sanitiser.
- **Integration (supertest):** login → edit → backup → restore; 409 on a stale etag; 401 without the cookie; uploads with a bad type or oversized file are rejected.
- **Fixtures:** copies of real components in `tests/fixtures/`. Tests run against a temporary copy, never the real site.
- **`cmsVerify.js`** runs in CI (GitHub Actions) on every push, so a markup change that drops a `data-cms` key is caught.

---

## 14. Phased plan

### Phase 0: preparation
- [ ] Confirm the production server can run Node.js next to the site files.
- [ ] Clean up stale leftovers on the site that would confuse the registry: the wrong placeholder IDs in `pages/index/index.html`, the unused `pages/index/index.js`, and duplicate loaders.

### Phase 1: backend foundation
- [ ] `package.json`, ESLint/Prettier, `server.js` / `app.js`, loaders.
- [ ] `config/env.js` with validation; `logger`, `ApiError`, `ApiResponse`, `asyncHandler`.
- [ ] Middlewares: requestId, error, notFound, validate, rateLimit.
- [ ] `/health`. Jest + supertest set up.

### Phase 2: login
- [ ] `admins.provider`, `createAdmin.js`.
- [ ] Login / logout / me, cookie, origin check, login rate limit.
- [ ] `auditLog.provider` writing login events.

### Phase 3: content engine (core)
- [ ] `siteFs.provider` (sandbox, atomic write), `lock.provider`, `backup.provider`.
- [ ] `htmlContent.provider` (extract + patch) with the full unit test suite.
- [ ] `buildRegistry.js`, then review `pages.registry.js`. `cmsScan.js` and `cmsVerify.js`.
- [ ] Tag Home and About Us components with `data-cms`.
- [ ] `/pages`, `/content` and `/history` endpoints.

### Phase 4: admin frontend
- [ ] Design tokens, base layout, login page.
- [ ] `http.js`, auth guard, router, store.
- [ ] Sidebar (tree, dropdowns, search, mobile drawer, keyboard).
- [ ] Page editor with field components, unsaved-changes guard, preview iframe, conflict dialog.
- [ ] Dashboard and history views.

### Phase 5: images
- [ ] Upload pipeline (multer → file-type → sharp) and image browser.
- [ ] Image field with replace, pick existing and alt text.

### Phase 6: roll out to every page
- [ ] Tag the remaining pages in sidebar order: Programs (and every sub-page), Impact, Get Involved, Media, Donation pages, Campaigns, header and footer.
- [ ] Security pass (§7.5) and backup pruning.
- [ ] Deployment (§12) and a one-page guide for editors.

---

## 15. Risks

| Risk | Mitigation |
|---|---|
| Tagging about 500 component files is the biggest effort. | `cmsScan.js` drafts the tags; review page by page in sidebar order. |
| A developer edits a component and removes a tag by accident. | `cmsVerify.js` in CI. |
| Some folders and files have spaces or odd characters (`Human…Animal Coexistence.jpeg`, `Child education/`). | The backend URL-encodes paths; new uploads use safe names. |
| A deploy from git overwrites edits made in the admin. | Commit server changes regularly (§12). |
| Browsers cache old HTML fragments. | New image names on upload; recommend short cache headers for `.html`. |

---

## 16. Conventions

- File names: `camelCase.<layer>.js` in the backend (`content.service.js`), `kebab-case.html` for frontend fragments.
- One concern per file. Named exports, except routers, which use `export default`.
- Async errors go through `asyncHandler`. Never use bare `try/catch` just to `res.status(500)`.
- Never log passwords, tokens or request bodies.
- Commit messages: `feat(admin-backend): …`, `feat(admin-frontend): …`, `chore(site): tag home hero with data-cms`.
- The `example.*` files in each folder are placeholders and get deleted once the first real file lands in that folder.
