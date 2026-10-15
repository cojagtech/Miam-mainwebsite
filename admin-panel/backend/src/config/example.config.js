// config/ — reads process.env once, validates it, and exports a frozen object.
// Nothing else in the app should touch process.env directly.
// Real files: env.js, db.js, cors.js, upload.js

export const exampleConfig = Object.freeze({
  port: Number(process.env.PORT) || 5000,
  siteRoot: process.env.SITE_ROOT, // absolute path to the live site's /frontend folder
});
