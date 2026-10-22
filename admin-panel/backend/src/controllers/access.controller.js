import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { accessService } from "../services/access.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const ctx = (req) => ({ ip: req.ip, requestId: req.id });

export const accessController = {
  list: asyncHandler(async (req, res) => {
    const data = await accessService.listAccounts(req.valid.query);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, data));
  }),

  pendingCount: asyncHandler(async (req, res) => {
    const count = await accessService.pendingCount();
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, { count }));
  }),

  updateRole: asyncHandler(async (req, res) => {
    const account = await accessService.updateRole(req.valid.params.id, req.valid.body.role, req.admin, ctx(req));
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, { account }, MESSAGES.ROLE_UPDATED));
  }),
};
