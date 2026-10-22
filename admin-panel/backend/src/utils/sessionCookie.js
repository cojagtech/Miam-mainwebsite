import { config } from "../config/env.js";

const { name, path, secure } = config.cookie;

// No Expires / Max-Age: a browser-session cookie, deleted when the browser is closed.
// The token inside expires on its own after SESSION_IDLE_MINUTES without renewal.
const OPTIONS = { httpOnly: true, secure, sameSite: "strict", path };

export const sessionCookie = {
  read: (req) => req.cookies?.[name],
  set: (res, token) => res.cookie(name, token, OPTIONS),
  clear: (res) => res.clearCookie(name, OPTIONS),
};
