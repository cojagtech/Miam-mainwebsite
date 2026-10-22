# Mïam Admin Panel — Implementation Plan

An admin panel that lets non-developers change the **text and images** on the Mïam Charitable Trust website without touching code.

- **Frontend:** plain HTML / CSS / JavaScript (ES modules, no framework, no build step), the same as the main site.
- **Backend:** Node.js 20+ and Express 5, layered as routes → controllers → services → providers.
- **Database:** Supabase (Postgres) for the admin panel's own data: accounts, login codes, audit log, backup history. Site content stays in the site's HTML files. Schema, migrations and the hand-over guide are in `admin-panel/database/` (see its README).
- **Location:** `admin-panel/` at the repo root, next to the public site in `frontend/`.

---

## 1. Scope

**In scope**

1. A login-protected admin panel with **email OTP sign-up and login** (no passwords). ✅ built (§6.1)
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
- Per-page permissions. Roles are `super_admin`, `admin` and `unauthorized` (§6.2); every admin can edit every page.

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
                                                                       ▼ DATABASE_URL (Postgres, TLS)
                                                         ┌───────────────────────────┐
                                                         │  Supabase                 │
                                                         │  schema miam_admin:       │
                                                         │    admins, otp_codes,     │
                                                         │    audit_log,             │
                                                         │    content_backups        │
                                                         │  Storage: content-backups │
                                                         └───────────────────────────┘
```

- **Site content** stays in the site's HTML files, which remain the single source of truth.
- **Admin data** lives in Supabase (§6).
- The backend can only write inside `SITE_ROOT`, and only to files listed in the page registry (§5).

---

## 4. Directory structure

`✅` = built. `✓` = folder exists with an `example.*` placeholder (so git tracks it). Everything else is still to be created.

```
admin-panel/
├── implementation.md
│
├── database/                             ✓   everything that defines the database
│   ├── README.md                         ✅ schema, setup, schema changes, hand-over to the client
│   └── migrations/
│       └── 0001_init.sql                 ✅ miam_admin schema: admins, otp_codes, audit_log,
│                                             content_backups, RLS, storage bucket
│
├── backend/
│   ├── package.json                      ✅
│   ├── .env.example                      ✅
│   ├── .gitignore                        ✅
│   ├── server.js                         ✅ runs loaders, starts jobs, app.listen, graceful shutdown
│   ├── app.js                            ✅ builds and exports the express app
│   │
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js                    ✅ validates process.env with Joi, exports frozen config
│   │   │   ├── cors.js                   ✅
│   │   │   └── upload.js                 # size limit, allowed image types
│   │   │
│   │   ├── constants/
│   │   │   ├── auth.js                   ✅ OTP purposes, audit actions
│   │   │   ├── httpStatus.js             ✅
│   │   │   ├── messages.js               ✅
│   │   │   └── fieldTypes.js
│   │   │
│   │   ├── loaders/
│   │   │   ├── index.js                  ✅ runs loaders in order
│   │   │   ├── db.loader.js              ✅ connection check, refuses to start with pending migrations
│   │   │   ├── site.loader.js            ✅ warns if SITE_ROOT isn't writable
│   │   │   └── express.loader.js         ✅ helmet, cors, cookies, json, compression, logging, routes, errors
│   │   │
│   │   ├── jobs/
│   │   │   └── cleanup.job.js            ✅ hourly: delete expired OTP codes
│   │   │
│   │   ├── routes/
│   │   │   ├── index.js                  ✅ mounts everything under /api/v1
│   │   │   ├── health.routes.js          ✅
│   │   │   ├── auth.routes.js            ✅
│   │   │   ├── pages.routes.js
│   │   │   ├── content.routes.js
│   │   │   ├── media.routes.js
│   │   │   └── history.routes.js
│   │   │
│   │   ├── controllers/                      one per route file (auth ✅, health ✅)
│   │   │
│   │   ├── services/
│   │   │   ├── auth.service.js           ✅ OTP sign-up / login, audit
│   │   │   ├── otp.service.js            ✅ issue / verify / revoke one-time codes
│   │   │   ├── token.service.js          ✅ sign and verify the JWT
│   │   │   ├── migration.service.js      ✅ apply / list database/migrations
│   │   │   ├── page.service.js           # registry → sidebar tree, page details
│   │   │   ├── content.service.js        # read fields, validate, save (the save pipeline, §7.4)
│   │   │   ├── media.service.js          # upload, process, list
│   │   │   └── history.service.js        # list backups, compare, restore
│   │   │
│   │   ├── repositories/                     the only files with SQL
│   │   │   ├── admins.repository.js      ✅
│   │   │   ├── otpCodes.repository.js    ✅
│   │   │   ├── auditLog.repository.js    ✅
│   │   │   ├── migrations.repository.js  ✅
│   │   │   └── contentBackups.repository.js
│   │   │
│   │   ├── middlewares/
│   │   │   ├── requestId.middleware.js   ✅ x-request-id on every request and log line
│   │   │   ├── auth.middleware.js        ✅ verify the login cookie → req.admin
│   │   │   ├── originCheck.middleware.js ✅ changing requests must come from an allowed origin
│   │   │   ├── validate.middleware.js    ✅ validate({ body, params, query }) with Joi
│   │   │   ├── rateLimit.middleware.js   ✅ OTP request/verify limits, general API limit
│   │   │   ├── notFound.middleware.js    ✅
│   │   │   ├── error.middleware.js       ✅ ApiError → JSON, 503 on database outage
│   │   │   └── upload.middleware.js      # multer memory storage + size and type limits
│   │   │
│   │   ├── validators/
│   │   │   ├── auth.validator.js         ✅
│   │   │   ├── common.validator.js       # page and section ids
│   │   │   ├── content.validator.js      # checks values against each field's type
│   │   │   └── media.validator.js
│   │   │
│   │   ├── providers/
│   │   │   ├── database.provider.js      ✅ pg pool (Supabase session pooler, TLS), query, transaction
│   │   │   ├── mail.provider.js          ✅ smtp / console
│   │   │   ├── siteFs.provider.js        # safeResolve(), read/write inside SITE_ROOT only, atomic write
│   │   │   ├── htmlContent.provider.js   # parse5: extractFields(html), patchFields(html, changes)
│   │   │   ├── sanitizer.provider.js     # allow-list for richtext
│   │   │   ├── image.provider.js         # sharp: resize to max 1920px, re-encode
│   │   │   ├── backup.provider.js        # upload/download file copies in Supabase Storage
│   │   │   └── lock.provider.js          # per-file mutex so two saves to one file run in turn
│   │   │
│   │   ├── registry/                     ✓
│   │   │   └── pages.registry.js         # sidebar tree + page → section → file mapping (§5)
│   │   │
│   │   └── utils/
│   │       ├── ApiError.js               ✅
│   │       ├── ApiResponse.js            ✅
│   │       ├── asyncHandler.js           ✅
│   │       ├── logger.js                 ✅ pino (pino-pretty in dev)
│   │       ├── hash.js                   # sha256 of file content → ETag
│   │       └── slugify.js
│   │
│   └── scripts/
│       ├── migrate.js                    ✅ npm run db:migrate / db:status
│       ├── buildRegistry.js              # draft registry entries from header.html + loadComponent calls
│       ├── cmsScan.js                    # propose data-cms tags; --write to apply
│       └── cmsVerify.js                  # check registry files exist and data-cms keys are unique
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

## 6. Admin data (Supabase)

Full schema and the hand-over guide: [`database/README.md`](database/README.md). Migrations: `database/migrations/*.sql`, applied with `npm run db:migrate`.

| Need | Where it lives |
|---|---|
| Admin accounts | `miam_admin.admins`, created by the sign-up flow (§6.1). No passwords are stored. |
| Pending OTP codes | `miam_admin.otp_codes`, holding the HMAC of each code plus expiry, attempts and sent time. Used codes are deleted immediately; an hourly job removes expired ones. |
| Undo / restore | `miam_admin.content_backups` (metadata) + private Storage bucket `content-backups` (the file copies). Old copies are pruned per file. *(The table and bucket exist; the feature comes with the content engine.)* |
| Change log | `miam_admin.audit_log`. Sign-up, login and logout are logged today; content changes will add page, section, keys and file in `details`. |
| Login session | signed JWT (HS256) in an httpOnly **browser-session** cookie `miam_admin`, not stored in the database. See §6.3 for when a new code is needed. Deleting an admin's row, or revoking their role, ends their session on their next request. |

**How the backend talks to the database**

- `providers/database.provider.js`: one `pg` connection pool (Supabase **Session pooler**, TLS) with `query` and `transaction`.
- `repositories/*.repository.js`: the only files with SQL. Services call repositories and never write SQL.
- Every check-and-change on login codes is a single SQL statement (upsert with a cooldown condition, delete-if-hash-matches), so two requests at once can't use one code twice.
- At startup `loaders/db.loader.js` checks the connection and refuses to start if a migration is pending or an applied migration was edited.
- If the database goes down, requests get **503 "The database is not reachable right now"** and `/health` reports `database: "down"`.

**Ownership:** the Supabase project currently belongs to a personal account. The steps for moving it to the client's account (project transfer, or new project + data copy) are in `database/README.md` §4.

### 6.1 Authentication: email OTP (built)

No passwords. Both sign-up and login work by emailing a 6-digit code.

```
Sign-up:  name + email ─▶ POST /auth/signup/request-otp ─▶ email with code
                          ├─ email already registered → 409 "User already exists"
                          └─ email not on SIGNUP_ALLOWED_EMAILS → 403
          email + code ─▶ POST /auth/signup/verify ─▶ account created as `unauthorized` (201),
                          NOT logged in; the page redirects to the public website (`redirectTo`)

Login:    email ─▶ POST /auth/login/request-otp ─▶ email with code
                   ├─ no account → 404 "No account found for this email"
                   └─ role unauthorized → 403 ACCESS_PENDING (no code sent)
          email + code ─▶ POST /auth/login/verify ─▶ logged in (200)
```

- **Who can sign up:** `SIGNUP_ALLOWED_EMAILS` holds a comma list of exact emails and/or `@domain.com` entries. Empty means sign-up is off, and `*` means anyone. `*` is refused in production. Sign-up only creates a request; nobody gets access until the super admin approves it (§6.2).
- **Codes:** 6 digits from `crypto.randomInt`. Only an HMAC-SHA256 (keyed with `JWT_SECRET`) is kept, and it's compared in constant time. A code is single-use and tied to one purpose (`signup` or `login`) and one email, so a login code can't finish a sign-up. It expires after `OTP_TTL_MINUTES` (10). After `OTP_MAX_ATTEMPTS` (5) wrong tries it is destroyed. A new code can't be requested during `OTP_RESEND_SECONDS` (60), and the API returns 429 with `retryAfter`. If the email fails to send, the code is withdrawn so the user can retry at once.
- **Rate limits per IP per 15 min:** `OTP_REQUEST_LIMIT` (5) code requests and `OTP_VERIFY_LIMIT` (10) verify attempts, on top of the general API limit.
- **Emails are normalised** (trimmed, lowercased) by the validator, so `Ridam@X.com` and `ridam@x.com` are the same account.
- **Race safety:** the unique constraint on `admins.email` makes the final decision (`insert … on conflict do nothing`), so two sign-ups for one email can't both succeed.
- **Email delivery:** `MAIL_TRANSPORT=smtp` uses nodemailer and is required in production. `console` prints the code in the server log for local development.
- **Trade-off, accepted on purpose:** "User already exists" and "No account found" tell a visitor whether an email is registered. That's fine for a small internal admin panel, and the rate limits keep it from being used for bulk checks.

### 6.2 Roles and Access Requests (built)

The role is stored in `miam_admin.admins.role` (migration `0002_roles.sql`) and loaded from the database on every request. A change takes effect on the person's very next request; there's no need to wait for their login to expire.

| Role | Who | Can |
|---|---|---|
| `super_admin` | exactly **one** (enforced by a unique index) | everything an admin can, plus **Access Requests** |
| `admin` | approved team members | log in, edit website content |
| `unauthorized` | everyone who signs up, until approved; or an admin whose access was revoked | nothing: can't log in. An open session is ended on its next request (401 ACCESS_PENDING). |

- **Setting the super admin** (server only, never through the UI): the person signs up first, then on the server run `npm run user:super-admin -- <email>`. Running it again with another email moves the role; the previous super admin becomes an admin.
- **Access Requests** is the super admin's screen: the topbar icon `admin_panel_settings` with a red badge showing how many requests are pending, route `#/access-requests`. It has two tabs:
  - **Pending requests**: *Approve as admin*
  - **Admins**: *Revoke access*, which asks for confirmation
- The super admin's own role can't be changed from the UI or API (400), and `super_admin` can't be assigned through the API (422).
- Every role change is written to `audit_log` as `access.role_change` with `{ accountId, accountEmail, from, to }`.
- Accounts that existed before roles were added were set to `admin`.

**Code:**
- backend:
  - `constants/roles.js`
  - `middlewares/role.middleware.js` (`authorize(...roles)`); `authenticate` also rejects `unauthorized`
  - `routes/access.routes.js`, `controllers/access.controller.js`, `services/access.service.js`, `validators/access.validator.js`
  - `scripts/setSuperAdmin.js`
- frontend: `js/api/access.api.js`, `js/views/accessRequests.view.js`, `css/access.css`, `main.js` (route + topbar icon), `login.js` (sign-up redirect, pending message)


### 6.3 When a new email code is needed (built)

An admin has to verify with a fresh email code when:

| Trigger | How |
|---|---|
| The **browser is closed** | The cookie has no `Expires` / `Max-Age`, so the browser deletes it on close. |
| **30 minutes without activity** (`SESSION_IDLE_MINUTES`) | Each token expires 30 min after it was issued. `authenticate` re-issues it on every successful request, so it only runs out when idle. In the browser, `js/services/session.service.js` sends the user to the login page (`?reason=idle`) after 30 min with no clicks, typing or scrolling. While they *are* active but not saving (e.g. typing a long text in the content dialog), it renews the session in the background every 5 min. |
| **12 hours after entering the code**, even if active (`SESSION_MAX_HOURS`) | The token carries `authTime` (when the code was entered). Renewal keeps it, and `tokenService.verify` rejects tokens older than the limit. |
| **Logout** or **access revoked** | The cookie is cleared, or the role check fails on the next request. |

The login page explains why the person is there (`?reason=idle|ended|revoked|logout`).

Note: browsers set to *"Continue where you left off"* may restore browser-session cookies after a restart. The 30-minute idle limit still applies, so a session left overnight is always over.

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
| GET | `/health` | public | liveness + database status (503 if the database is down) ✅ |
| POST | `/auth/signup/request-otp` | public, rate limited | `{ name, email }` → emails a code; 409 if the email exists, 403 if not allowed ✅ |
| POST | `/auth/signup/verify` | public, rate limited | `{ email, otp }` → creates the account, sets the cookie (201) ✅ |
| POST | `/auth/login/request-otp` | public, rate limited | `{ email }` → emails a code; 404 if no account ✅ |
| POST | `/auth/login/verify` | public, rate limited | `{ email, otp }` → sets the cookie ✅ |
| POST | `/auth/logout` | any | clears the cookie ✅ |
| GET | `/auth/me` | logged in | current admin, including `role` ✅ |
| GET | `/access/accounts?role=unauthorized\|admin` | super admin | accounts other than the super admin, plus `pendingCount` ✅ |
| GET | `/access/pending-count` | super admin | number of pending requests (topbar badge) ✅ |
| PATCH | `/access/accounts/:id/role` | super admin | `{ role: "admin" \| "unauthorized" }` → approve / revoke ✅ |
| GET | `/pages/tree` | logged in | sidebar tree |
| GET | `/pages/:pageId` | logged in | page details + sections + preview URL |
| GET | `/content/:pageId/:sectionId` | logged in | fields of one section + `etag` |
| PATCH | `/content/:pageId/:sectionId` | logged in | `{ etag, changes: { key: value } }` → save (§7.4) |
| POST | `/media` | logged in | image upload → `{ url, width, height, size }` |
| GET | `/media?folder=` | logged in | browse existing site images and uploads |
| GET | `/history?page=&section=` | logged in | backups for a page or section, newest first, with who changed it |
| GET | `/history/:backupId/diff` | logged in | before/after of the changed fields |
| POST | `/history/:backupId/restore` | logged in | restore a backup (this also backs up the current version first) |
| GET | `/history/log?limit=` | logged in | recent entries from `miam_admin.audit_log` for the dashboard |

### 7.4 Save pipeline (`content.service.save`)

1. Look up `pageId` and `sectionId` in the registry and get the file. Return 404 if they're not in the registry.
2. Use `siteFs.safeResolve(file)`, which refuses absolute paths, `..`, symlinks that lead outside SITE_ROOT, and anything that isn't `.html`.
3. Take the per-file lock (`lock.provider`).
4. Read the file and compute its sha256. If it differs from the `etag` the client sent, return **409 Conflict** ("This section was changed by someone else, reload").
5. Run `htmlContent.extractFields`. Every key in `changes` must exist, and each value must match its field type (`content.validator`): text length, image path only under `/frontend/assets/`, alt text required.
6. Clean richtext with `sanitizer.provider`.
7. Back up the file (`backup.provider` uploads it to the `content-backups` bucket and adds a `content_backups` row).
8. Run `htmlContent.patchFields`, which splices only the changed ranges.
9. Re-parse the result as a safety check: all keys must still be present.
10. Write atomically: write to `file.tmp`, then rename it over the original.
11. Insert the `audit_log` row and release the lock.
12. Return the new fields and the new `etag`.

### 7.5 Security checklist

- Email OTP login with no passwords. Code handling and rate limits are described in §6.1.
- The JWT goes in an **httpOnly, SameSite=Strict, Path=/api** cookie (also `Secure` in production), never in `localStorage`. Requests that change data from a browser must come from this server or a `CORS_ORIGIN` origin (`originCheck`).
- In production the server refuses to start if `MAIL_TRANSPORT` isn't `smtp`, if `SIGNUP_ALLOWED_EMAILS` is `*`, or if `JWT_SECRET` still has the example value.
- CORS allows only the admin frontend's origin. `helmet` defaults are on.
- **Path sandbox:** only files in the registry are writable, and every path goes through `safeResolve`.
- Uploads: file type checked from the file's magic bytes (`file-type`), not its extension. Size-limited. Re-encoding with sharp removes metadata and anything embedded. File names are generated (`<slug>-<shortHash>.<ext>`), never taken from the user.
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

- `pages/login.html` ✅: Log in / Sign up tabs → email (plus name for sign-up) → 6-digit code with a resend countdown. "User already exists" offers *Log in instead*, and "No account found" offers *Sign up instead*. The code is submitted automatically once 6 digits are typed or pasted. On success it redirects to `app.html`. `#signup` in the URL opens the Sign up tab.
- `pages/app.html`: topbar (logo, page search, admin name, logout), sidebar and `<main id="view">`.
- Hash router (`core/router.js`):

  | Route | View |
  |---|---|
  | `#/dashboard` | recent changes from the log, quick links |
  | `#/pages/:pageId` | page editor |
  | `#/pages/:pageId/:sectionId` | page editor with that section open |
  | `#/history` | all backups, filter by page, restore |

- `core/authGuard.js` ✅: `requireAdmin()` calls `/auth/me` and sends the user to the login page on 401. `redirectIfLoggedIn()` skips the login page when a session already exists.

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

`backend/.env.example` lists what you need to set. `config/env.js` validates everything with Joi at startup and stops the server with a clear message if anything is missing or wrong.

**Required**

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Supabase **Session pooler** connection string (password URL-encoded). TLS is always on. |
| `JWT_SECRET` | signs the login cookie and keys the OTP hashes (32+ characters) |
| `SIGNUP_ALLOWED_EMAILS` | who may sign up (§6.1) |
| `MAIL_TRANSPORT` | `console` (dev) or `smtp`; with `smtp` also `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (a display name alone is fine; the address then comes from `SMTP_USER`) |

**Optional (defaults in `env.js`)**

| Variable | Default |
|---|---|
| `NODE_ENV`, `PORT` | `development`, `5000` |
| `SITE_ROOT` | `../../frontend`, i.e. this repo's site folder, so it works on every machine without changes. Relative paths resolve from `admin-panel/backend`. Set it only when the site lives elsewhere (e.g. `/var/www/miam/frontend` on the server). The backend can't write outside it. |
| `SITE_URL` | empty: the backend serves the public site itself at `/frontend/…` for previews (no XAMPP needed). Set it only when the site is hosted elsewhere, e.g. `https://miamcharitabletrust.com`. |
| `SESSION_IDLE_MINUTES` | `30`: logged out after this long without activity (§6.3) |
| `SESSION_MAX_HOURS` | `12`: a new code is needed after this long even when active (§6.3) |
| `CORS_ORIGIN` | empty. In development any `localhost` / `127.0.0.1` port (e.g. Live Server) is allowed automatically; in production list the admin UI's origin here if it isn't served by the backend. |
| `OTP_TTL_MINUTES`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_SECONDS` | `10`, `5`, `60` |
| `OTP_REQUEST_LIMIT`, `OTP_VERIFY_LIMIT` (per IP per 15 min) | `5`, `10` |
| `LOG_LEVEL` | `info` |

Upload size and backup count will be added with the features that use them.

The admin frontend has no settings file to edit: `frontend/js/config/config.js` works out the API and site address from the page's own URL.

---

## 11. Dependencies

| Purpose | Package |
|---|---|
| server | `express@5`, `helmet`, `cors`, `compression`, `cookie-parser` |
| database | `pg` (node-postgres) |
| auth | `jsonwebtoken`, `nodemailer` (OTP emails) |
| validation | `joi` |
| HTML | `parse5` (with `sourceCodeLocationInfo`), `sanitize-html` |
| images | `multer`, `sharp`, `file-type` |
| safety | `express-rate-limit`, `async-mutex` (per-file lock) |
| logging | `pino`, `pino-http`, `pino-pretty` (dev) |
| config | `dotenv` |
| dev | `pino-pretty`; `node --watch` replaces nodemon |

Module format: **ES modules** (`"type": "module"`), Node 20 LTS or newer.

**npm scripts:** `dev` (`node --watch`), `start`, `db:migrate`, `db:status` ✅; later `lint`, `format`, `registry:build`, `cms:scan`, `cms:verify`.

---

## 12. Running and deploying

**Local**

1. In `admin-panel/backend`: `cp .env.example .env`, set a random `JWT_SECRET` and the Supabase `DATABASE_URL`. Nothing machine-specific is needed: the site folder is found relative to the repo. Then run `npm i`, `npm run db:migrate` and `npm run dev`.
2. Open `http://localhost:5000/admin/` for the admin. The public site is at `http://localhost:5000/frontend/pages/index/index.html`, with no XAMPP needed.
3. Sign up. With `MAIL_TRANSPORT=console` the code appears in the backend terminal. Live Server also works: open it on the same hostname as the API, because `localhost` and `127.0.0.1` count as different sites for the cookie.

**Production: decided layout (2026-10-19)**

The website and admin panel are on the **same server, in different folders**. The website is uploaded once and after that changed only through the admin.

```
/var/www/miam-site/          ← website (contains frontend/), served at https://miamcharitabletrust.com
/var/www/miam-admin/         ← this admin-panel folder; Node backend (PM2) at https://admin.miamcharitabletrust.com
```

`admin-panel/backend/.env` on the server:

```
NODE_ENV=production
SITE_ROOT=/var/www/miam-site/frontend
SITE_URL=https://miamcharitabletrust.com
SIGNUP_ALLOWED_EMAILS=<real emails or @domain — not *>
MAIL_TRANSPORT=smtp   (+ SMTP_* settings)
```

- The Node process's user needs **write permission** on `SITE_ROOT` (and on `frontend/assets/` once image uploads exist).
- With `SITE_URL` set, the backend no longer serves the site at `/frontend`; previews use the real domain. The "Open live page" link and image thumbnails must be built from `SITE_URL` (see `pending-fixes.md` §7).
- Since the site isn't deployed from git, **the server copy is the only up-to-date version** of the site's content. Keep server backups of `/var/www/miam-site`. The Supabase backup history (`pending-fixes.md` §4) covers single edits, not a lost server.

**General**

- The backend must run **on the same server as the site files**, since it writes to them directly. That needs a VPS or a cPanel host with Node.js support. Run it under PM2, behind Nginx/Apache with HTTPS. If the deployed repo keeps the same layout (`frontend/` next to `admin-panel/`), no `SITE_ROOT` is needed. Otherwise set `SITE_ROOT` and `SITE_URL` to the live site.
- The backend also serves `admin-panel/frontend` as static files at `/admin`, so the frontend and API share one origin. This keeps cookie handling simple.
- `admin-panel/` must **not** be inside the public web root.
- **Git:** changes made through the admin land in the server's copy of the site. The team should either commit those regularly or treat the server as the source of truth, so a later deploy from git doesn't overwrite them.

---

## 13. Quality checks

The project has **no automated test suite** (decided on purpose). Instead:

- **Manual check before each release:** sign up, then "User already exists" for the same email, then login, a wrong code, logout. Then edit a section, check the site, restore the backup.
- **`npm run cms:verify`** (Phase 3) is run before deploying, so a markup change that drops a `data-cms` key is caught.
- **Startup checks** stop the server on bad settings, an unreachable database or pending migrations.

---

## 14. Phased plan

### Phase 0: preparation
- [ ] Confirm the production server can run Node.js next to the site files.
- [ ] Clean up stale leftovers on the site that would confuse the registry: the wrong placeholder IDs in `pages/index/index.html`, the unused `pages/index/index.js`, and duplicate loaders.

### Phase 1: backend foundation
- [x] `package.json`, `server.js` / `app.js`, loaders.
- [x] `config/env.js` with validation; `logger`, `ApiError`, `ApiResponse`, `asyncHandler`.
- [x] Middlewares: requestId, error, notFound, validate, rateLimit, originCheck.
- [x] `/health` with database status.
- [ ] ESLint/Prettier.

### Phase 1b: database (Supabase)
- [x] `database/migrations/0001_init.sql` (admins, otp_codes, audit_log, content_backups, RLS, storage bucket) and `database/README.md` (schema + hand-over guide).
- [x] `pg` pool provider, repositories, migration runner (`db:migrate`, `db:status`), startup check, 503 on database outage, hourly cleanup of expired codes.
- [x] Run `npm run db:migrate` against the Supabase project (personal account, region ap-northeast-2).
- [ ] Move the Supabase project to the client's account (`database/README.md` §4).

### Phase 2: authentication (email OTP)
- [x] `admins`, `otpCodes` and `auditLog` repositories, `mail` provider.
- [x] Sign-up and login by emailed code, logout, me, cookie, origin check, rate limits (§6.1).
- [x] Login / sign-up page and a protected app shell with logout in the admin frontend.
- [ ] Configure real SMTP (e.g. a Google Workspace or transactional mail account) before going live.

### Phase 3: content engine (core)
- [ ] `siteFs.provider` (sandbox, atomic write), `lock.provider`, `backup.provider` (Supabase Storage via `@supabase/supabase-js`; needs `SUPABASE_URL` + service role key in `.env`).
- [ ] `htmlContent.provider` (extract + patch).
- [ ] `buildRegistry.js`, then review `pages.registry.js`. `cmsScan.js` and `cmsVerify.js`.
- [ ] Tag Home and About Us components with `data-cms`.
- [ ] `/pages`, `/content` and `/history` endpoints.

### Phase 4: admin frontend
- [x] Design tokens, base styles, login page, topbar.
- [x] `http.js`, auth guard.
- [ ] Router, store.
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
| A developer edits a component and removes a tag by accident. | Run `cms:verify` before deploying. |
| The Supabase project sits on a personal account. | Hand-over guide in `database/README.md` §4; do it before go-live. |
| Supabase can pause Free-plan projects that are inactive for a while. | Use a paid plan for production; on Free, restore the project from the dashboard if it gets paused. |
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
