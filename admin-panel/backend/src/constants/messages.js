export const MESSAGES = Object.freeze({
  OK: "OK",
  VALIDATION_FAILED: "Validation failed",
  ROUTE_NOT_FOUND: "Route not found",
  INVALID_JSON: "Request body is not valid JSON",
  BODY_TOO_LARGE: "Request body is too large",
  ORIGIN_NOT_ALLOWED: "Request origin is not allowed",
  TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
  SERVER_ERROR: "Something went wrong. Please try again.",
  DB_UNAVAILABLE: "The database is not reachable right now. Please try again in a moment.",

  USER_EXISTS: "User already exists",
  USER_NOT_FOUND: "No account found for this email",
  SIGNUP_NOT_ALLOWED: "This email is not allowed to sign up",
  OTP_SENT: "A verification code has been sent to your email",
  OTP_EXPIRED: "Code expired or not requested. Please request a new code.",
  OTP_TOO_MANY_ATTEMPTS: "Too many incorrect attempts. Please request a new code.",
  MAIL_FAILED: "Could not send the email. Please try again in a moment.",
  SIGNUP_SUCCESS: "Account created",
  LOGIN_SUCCESS: "Logged in",
  LOGOUT_SUCCESS: "Logged out",
  AUTH_REQUIRED: "Please log in",
  SESSION_EXPIRED: "Your session has ended. Please log in again with a new code.",
  SIGNUP_PENDING: "Account created. The super admin has to approve it before you can log in.",
  ACCESS_PENDING: "Your account is waiting for approval by the super admin.",
  FORBIDDEN: "You don't have permission to do this",

  ROLE_UPDATED: "Role updated",
  ACCOUNT_NOT_FOUND: "Account not found",
  CANNOT_CHANGE_SUPER_ADMIN: "The super admin's role can't be changed here",

  SECTION_NOT_FOUND: "This section doesn't exist",
  CONTENT_CONFLICT: "Someone else changed this section since you opened it. Reload to see the latest version, then make your change again.",
  CONTENT_SAVED: "Changes saved — they're live on the website",
  CONTENT_UNCHANGED: "Nothing changed — the values are the same as on the website",
  CONTENT_RESTORED: "Earlier version restored — it's live on the website",
  CONTENT_STRUCTURE_CHANGED: "The save was stopped because it would have damaged the section's structure. Nothing was changed.",
  BACKUP_FAILED: "Couldn't store a backup of the current version, so nothing was saved. Please try again.",
  VERSION_NOT_FOUND: "That version doesn't exist (it may have been cleaned up)",
});

// Machine-readable reasons sent in error `details.code`, for the frontend to branch on.
export const ERROR_CODES = Object.freeze({
  ACCESS_PENDING: "ACCESS_PENDING",
  SESSION_ENDED: "SESSION_ENDED",
});
