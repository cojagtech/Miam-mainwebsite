// Access Requests: the super admin approves new sign-ups as admins and revokes access.
// The super admin's own role is never changed here (see scripts/setSuperAdmin.js).

import { AUDIT_ACTION } from "../constants/auth.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ROLES } from "../constants/roles.js";
import { adminsRepository } from "../repositories/admins.repository.js";
import { auditLogRepository } from "../repositories/auditLog.repository.js";
import { ApiError } from "../utils/ApiError.js";

export const accessService = {
  async listAccounts({ role } = {}) {
    const [accounts, pendingCount] = await Promise.all([
      adminsRepository.list({ role }),
      adminsRepository.countByRole(ROLES.UNAUTHORIZED),
    ]);
    return { accounts, pendingCount };
  },

  pendingCount() {
    return adminsRepository.countByRole(ROLES.UNAUTHORIZED);
  },

  // `superAdmin` is req.admin; `ctx` is { ip, requestId } for the audit log.
  async updateRole(accountId, role, superAdmin, ctx) {
    if (accountId === superAdmin.id) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.CANNOT_CHANGE_SUPER_ADMIN);
    }

    const result = await adminsRepository.updateRole(accountId, role, superAdmin.id);
    if (!result) {
      const exists = await adminsRepository.findById(accountId);
      throw exists
        ? new ApiError(HTTP_STATUS.BAD_REQUEST, MESSAGES.CANNOT_CHANGE_SUPER_ADMIN)
        : new ApiError(HTTP_STATUS.NOT_FOUND, MESSAGES.ACCOUNT_NOT_FOUND);
    }

    await auditLogRepository.create({
      action: AUDIT_ACTION.ROLE_CHANGE,
      admin: superAdmin,
      ...ctx,
      details: {
        accountId,
        accountEmail: result.admin.email,
        from: result.previousRole,
        to: result.admin.role,
      },
    });

    return result.admin;
  },
};
