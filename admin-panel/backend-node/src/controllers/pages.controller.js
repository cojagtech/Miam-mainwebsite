// admin-panel/backend/src/controllers/pages.controller.js
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { pageService } from "../services/page.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const pagesController = {
  getTree: asyncHandler(async (req, res) => {
    const tree = pageService.getTree();
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, tree, MESSAGES.OK));
  }),

  getPage: asyncHandler(async (req, res) => {
    const { pageId } = req.valid.params;
    const page = pageService.getPage(pageId);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, page, MESSAGES.OK));
  }),
};
