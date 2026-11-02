# Image Upload: Files to Copy to the Server

Copy 13 files to the server to add image upload to the admin panel. No database changes are needed, so there is no SQL to run and no need to run `migrate.php`.

- **Copy from:** `C:\Users\HP\Desktop\Github\COJAG\miam\admin-panel\`
- **Copy to:** `/home3/surja8og/miam-admin/`
- **Back up first:** download the 11 existing server files marked Replace below, so you can roll back.

Do not upload any of these:

- `backend/.env` or `backend/storage/`: these hold the server's own settings and logs.
- The website's `frontend/` folder: the server copy holds edits made through the admin panel. `new-images/` is created there on the first upload.
- `server-setup.md`, `backend/CPANEL-HOSTING.md` or this file: these are documentation only.

## Files to copy

Each path below is the same on your PC and on the server, relative to the two folders above. Two files are new and 11 replace existing files.

| # | File | Action | What changed |
|---|---|---|---|
| 1 | `backend/src/Controllers/UploadsController.php` | New | Handles the upload request |
| 2 | `backend/src/Services/ImageUploadService.php` | New | Checks, names and stores the image |
| 3 | `backend/src/Constants/Auth.php` | Replace | Audit log action for uploads |
| 4 | `backend/src/Constants/FieldTypes.php` | Replace | Allows `/frontend/new-images/` image paths |
| 5 | `backend/src/Constants/Messages.php` | Replace | Upload messages |
| 6 | `backend/src/Http/Request.php` | Replace | Reads uploaded files |
| 7 | `backend/src/Providers/SiteFs.php` | Replace | Moves the upload into the website folder |
| 8 | `backend/src/Routes.php` | Replace | Adds the upload route |
| 9 | `backend/src/Validation/ContentFields.php` | Replace | Updated path error message |
| 10 | `frontend/css/editor.css` | Replace | Upload button styling |
| 11 | `frontend/js/api/content.api.js` | Replace | Upload API call |
| 12 | `frontend/js/api/http.js` | Replace | Sends files to the server |
| 13 | `frontend/js/components/contentModal.js` | Replace | Upload button and preview in the editor |

The `frontend/` paths here are the admin panel's own files in `miam-admin/frontend/`, not the public website. For example, file 1 goes to `/home3/surja8og/miam-admin/backend/src/Controllers/UploadsController.php`.

Copy all 13 together, because the backend and editor files depend on each other.

## Optional file: only if uploads fail

Copy this file only if an image under 5 MB gets a "too large" error, which means the server's PHP limit is too low.

- **Copy from:** `admin-panel\deploy\cpanel-admin-web\.user.ini`
- **Copy to:** `/home3/surja8og/admin.miamcharitabletrust.com/.user.ini`

This goes in the admin web folder, not in `miam-admin/`. If a `.user.ini` is already there, add these lines to it instead of replacing it:

```ini
upload_max_filesize = 6M
post_max_size = 8M
display_errors = Off
```

Turn on **Show Hidden Files** in File Manager to see it. PHP can take about 5 minutes to pick up the change. This doesn't apply on every PHP setup; if the error stays, set the same limits in cPanel's MultiPHP INI Editor.

## Checks after copying

The feature was tested locally but not yet on the server, so run these once, on a section that is safe to change.

- [ ] Refresh the admin panel with Ctrl+F5, so the browser loads the new files.
- [ ] Open https://admin.miamcharitabletrust.com/api/v1/health and confirm it shows `"schema":"ok"`.
- [ ] Edit a section with an image and click **Upload image**. The preview and path should update.
- [ ] Click **Save Changes** and confirm the new image shows on the website.
- [ ] Confirm the file is in `frontend/new-images/<today's date>/` in the website folder on the server.
- [ ] Use **History > Restore** and confirm the old image is back on the website.

Do not delete or rename anything in `new-images/` later. Older versions in History may still point to those images.
