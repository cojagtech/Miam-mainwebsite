import { http } from "./http.js";

// Access Requests (super admin only).
export const accessApi = {
  listAccounts: (role) => http.get(`/access/accounts${role ? `?role=${encodeURIComponent(role)}` : ""}`),
  pendingCount: () => http.get("/access/pending-count"),
  setRole: (id, role) => http.patch(`/access/accounts/${encodeURIComponent(id)}/role`, { role }),
};
