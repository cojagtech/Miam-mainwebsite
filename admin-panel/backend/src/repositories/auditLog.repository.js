// miam_admin.audit_log — append-only.

import { db } from "../providers/database.provider.js";

export const auditLogRepository = {
  async create({ action, admin, ip, requestId, details = {} }) {
    await db.query(
      `insert into miam_admin.audit_log (action, admin_id, admin_email, ip, request_id, details)
       values ($1, $2, $3, $4, $5, $6)`,
      [action, admin?.id ?? null, admin?.email ?? null, ip ?? null, requestId ?? null, details],
    );
  },

  // Returns how many entries were removed.
  async deleteOlderThan(days) {
    const { rowCount } = await db.query(
      `delete from miam_admin.audit_log where created_at < now() - make_interval(days => $1)`,
      [days],
    );
    return rowCount;
  },
};
