// admin-panel/frontend/js/api/content.api.js
import { http } from "./http.js";

export const contentApi = {
  /**
   * Fetches the editable fields and undo status for a section
   * @param {string} pageId
   * @param {string} sectionId
   */
  async getContent(pageId, sectionId) {
    const res = await http.get(`/content/${encodeURIComponent(pageId)}/${encodeURIComponent(sectionId)}`);
    return res.data;
  },

  /**
   * Saves updated field values for a section
   * @param {string} pageId
   * @param {string} sectionId
   * @param {Record<string, any>} updates
   * @param {string} [ifMatch]
   */
  async saveContent(pageId, sectionId, updates, ifMatch = null) {
    const res = await http.put(
      `/content/${encodeURIComponent(pageId)}/${encodeURIComponent(sectionId)}`,
      { updates, ifMatch }
    );
    return res.data;
  },

  /**
   * Restores the single previous version for a section
   * @param {string} pageId
   * @param {string} sectionId
   */
  async undoContent(pageId, sectionId) {
    const res = await http.post(
      `/content/${encodeURIComponent(pageId)}/${encodeURIComponent(sectionId)}/undo`,
      {}
    );
    return res.data;
  },
};
