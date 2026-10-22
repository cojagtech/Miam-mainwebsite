// admin-panel/frontend/js/api/pages.api.js
// The page tree comes only from the backend registry (backend/src/registry/pages.registry.js).
// There is deliberately no local copy: if the API fails, callers show an error.
import { http } from "./http.js";

export const pagesApi = {
  async getTree() {
    const res = await http.get("/pages/tree");
    return res.data;
  },

  // Resolves with the page, or null if no page has this id.
  async getPage(pageId) {
    try {
      const res = await http.get(`/pages/${encodeURIComponent(pageId)}`);
      return res.data;
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },
};
