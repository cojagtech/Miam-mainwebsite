export const OTP_PURPOSE = Object.freeze({ SIGNUP: "signup", LOGIN: "login" });

export const AUDIT_ACTION = Object.freeze({
  SIGNUP: "auth.signup",
  LOGIN: "auth.login",
  LOGOUT: "auth.logout",
  ROLE_CHANGE: "access.role_change",
  CONTENT_UPDATE: "content.update",
  CONTENT_RESTORE: "content.restore",
});
