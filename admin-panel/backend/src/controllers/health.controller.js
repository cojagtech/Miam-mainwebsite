import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiResponse } from "../utils/ApiResponse.js";

export const healthController = {
  check: (req, res) => {
    res
      .status(HTTP_STATUS.OK)
      .json(new ApiResponse(HTTP_STATUS.OK, { status: "ok", uptimeSeconds: Math.round(process.uptime()) }));
  },
};
