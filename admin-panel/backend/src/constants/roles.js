export const ROLES = Object.freeze({
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  UNAUTHORIZED: "unauthorized",
});

// Roles that may log in and use the admin panel.
export const STAFF_ROLES = Object.freeze([ROLES.SUPER_ADMIN, ROLES.ADMIN]);

// Roles the super admin can give through Access Requests (super_admin is set from the CLI).
export const ASSIGNABLE_ROLES = Object.freeze([ROLES.ADMIN, ROLES.UNAUTHORIZED]);
