// providers/ — wrappers around outside things. Services use these, never fs / parse5 / sharp directly.
// Real files:
//   siteFs.provider.js      sandboxed read/write inside SITE_ROOT, atomic write
//   htmlContent.provider.js parse5: read data-cms elements, patch them in place
//   sanitizer.provider.js   allow-list for richtext
//   image.provider.js       sharp: resize + compress uploads
//   backup.provider.js      copy a file to storage/backups before every write
//   lock.provider.js        per-file mutex
//   admins.provider.js      read storage/admins.json (login accounts)
//   auditLog.provider.js    append one line per change to logs/audit.log

export const exampleProvider = {
  async read(relPath) {
    // resolve relPath against SITE_ROOT, refuse anything that escapes it, return contents
  },
};
