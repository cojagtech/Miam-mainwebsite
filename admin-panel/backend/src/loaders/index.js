import { dbLoader } from "./db.loader.js";
import { expressLoader } from "./express.loader.js";
import { siteLoader } from "./site.loader.js";

export async function load(app) {
  await dbLoader();
  await siteLoader();
  expressLoader(app);
  return app;
}
