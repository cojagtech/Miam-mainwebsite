// admin-panel/backend/src/services/page.service.js
import { pagesRegistry, findPageInTree } from "../registry/pages.registry.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";

export const pageService = {
  // Returns the entire navigation tree for the admin sidebar
  getTree() {
    return pagesRegistry;
  },

  // Returns a specific page and its editable sections
  getPage(pageId) {
    const page = findPageInTree(pageId);
    if (!page) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Page '${pageId}' not found in registry`);
    }
    return page;
  }
};
