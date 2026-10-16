// admin-panel/backend/src/controllers/content.controller.js
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { contentService } from "../services/content.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const contentController = {
  getSection: asyncHandler(async (req, res) => {
    const { pageId, sectionId } = req.valid?.params || req.params;
    const result = await contentService.getSectionContent(pageId, sectionId);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, result, MESSAGES.OK));
  }),

  updateSection: asyncHandler(async (req, res) => {
    const { pageId, sectionId } = req.valid?.params || req.params;
    const { updates, ifMatch } = req.valid?.body || req.body;
    const adminUser = req.admin || null;

    const result = await contentService.saveSectionContent(pageId, sectionId, updates, ifMatch, adminUser);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, result, "Content updated successfully"));
  }),

  undoSection: asyncHandler(async (req, res) => {
    const { pageId, sectionId } = req.valid?.params || req.params;
    const adminUser = req.admin || null;

    const result = await contentService.undoSectionContent(pageId, sectionId, adminUser);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, result, "Last change undone successfully"));
  }),
};
