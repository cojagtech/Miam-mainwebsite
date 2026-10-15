import { expressLoader } from "./express.loader.js";
import { storageLoader } from "./storage.loader.js";

export async function load(app) {
  await storageLoader();
  expressLoader(app);
  return app;
}
