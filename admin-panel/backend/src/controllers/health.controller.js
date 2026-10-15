import { HTTP_STATUS } from "../constants/httpStatus.js";
import { db } from "../providers/database.provider.js";
import { ApiResponse } from "../utils/ApiResponse.js";

export const healthController = {
  check: async (req, res) => {
    const database = await db.query("select 1").then(
      () => "ok",
      () => "down",
    );
    const status = database === "ok" ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;
    res
      .status(status)
      .json(new ApiResponse(status, { status: database === "ok" ? "ok" : "degraded", database, uptimeSeconds: Math.round(process.uptime()) }));
  },
};
