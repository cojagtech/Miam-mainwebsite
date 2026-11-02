// admin-panel/frontend/js/api/content.api.js
import { http } from "./http.js";

const sectionPath = (pageId, sectionId) => `/content/${encodeURIComponent(pageId)}/${encodeURIComponent(sectionId)}`;

export const contentApi = {
  // Editable fields, checksum (etag) and number of stored versions for a section.
  async getContent(pageId, sectionId) {
    const res = await http.get(sectionPath(pageId, sectionId));
    return res.data;
  },

  // `updates` holds only the changed fields; `ifMatch` is the etag the editor loaded.
  // Resolves with { ...section, saved, message }.
  async saveContent(pageId, sectionId, updates, ifMatch) {
    const res = await http.patch(sectionPath(pageId, sectionId), { updates, ifMatch });
    return { ...res.data, message: res.message };
  },

  // Earlier versions of the section's file, newest first.
  async getHistory(pageId, sectionId) {
    const res = await http.get(`${sectionPath(pageId, sectionId)}/history`);
    return res.data;
  },

  async restoreVersion(pageId, sectionId, versionId, ifMatch) {
    const res = await http.post(`${sectionPath(pageId, sectionId)}/history/${encodeURIComponent(versionId)}/restore`, {
      ifMatch,
    });
    return res.data;
  },

  // Stores an image on the website. Resolves with { path, ... }; the path goes live once the
  // section using it is saved.
  async uploadImage(file) {
    const form = new FormData();
    form.append("image", file);
    const res = await http.post("/uploads/images", form);
    return res.data;
  },
};
