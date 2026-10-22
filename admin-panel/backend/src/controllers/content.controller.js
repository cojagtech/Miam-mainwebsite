import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { contentService } from "../services/content.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const ctx = (req) => ({ ip: req.ip, requestId: req.id });
const ok = (res, data, message) => res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, data, message));

export const contentController = {
  getSection: asyncHandler(async (req, res) => {
    const { pageId, sectionId } = req.valid.params;
    ok(res, await contentService.getSection(pageId, sectionId));
  }),

  updateSection: asyncHandler(async (req, res) => {
    const { pageId, sectionId } = req.valid.params;
    const { updates, ifMatch } = req.valid.body;
    const result = await contentService.saveSection(pageId, sectionId, updates, ifMatch, req.admin, ctx(req));
    ok(res, result, result.saved ? MESSAGES.CONTENT_SAVED : MESSAGES.CONTENT_UNCHANGED);
  }),

  listHistory: asyncHandler(async (req, res) => {
    const { pageId, sectionId } = req.valid.params;
    ok(res, await contentService.listHistory(pageId, sectionId));
  }),

  restoreVersion: asyncHandler(async (req, res) => {
    const { pageId, sectionId, backupId } = req.valid.params;
    const result = await contentService.restoreVersion(pageId, sectionId, backupId, req.valid.body.ifMatch, req.admin, ctx(req));
    ok(res, result, MESSAGES.CONTENT_RESTORED);
  }),
};
