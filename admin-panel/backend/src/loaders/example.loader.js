// loaders/ — boot steps run once from server.js (check SITE_ROOT + storage folders -> express -> routes).
// Real files: index.js, storage.loader.js, express.loader.js

export async function exampleLoader(app) {
  // e.g. app.use(helmet()); app.use(express.json({ limit: "1mb" }));
  return app;
}
