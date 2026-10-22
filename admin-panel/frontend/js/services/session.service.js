// Keeps the login session in step with what the admin is doing:
// - while they're active (typing, clicking, scrolling), the session is renewed in the
//   background, so a long edit in the content dialog doesn't get them logged out;
// - after `idleTimeoutSeconds` with no activity, they're sent to the login page for a new code
//   (the server enforces the same limit; this just does it on time and with a clear message).

import { authApi } from "../api/auth.api.js";
import { setHttpHooks } from "../api/http.js";
import { ROUTES } from "../config/config.js";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "input"];
const RENEW_EVERY_MS = 5 * 60 * 1000; // renew at most every 5 min while active
const CHECK_EVERY_MS = 30 * 1000;

let ended = false;

export function endSession(reason) {
  if (ended) return;
  ended = true;
  window.location.replace(`${ROUTES.LOGIN}?reason=${encodeURIComponent(reason)}`);
}

export function startSessionWatch({ idleTimeoutSeconds }) {
  const idleMs = idleTimeoutSeconds * 1000;
  let lastActivity = Date.now();
  let lastRenewal = Date.now();
  let renewing = false;

  setHttpHooks({
    onSuccess: () => {
      lastRenewal = Date.now();
    },
    onSessionEnded: (error) => {
      endSession(error.details.code === "ACCESS_PENDING" ? "revoked" : "ended");
    },
  });

  const markActive = () => {
    lastActivity = Date.now();
  };
  ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, markActive, { passive: true, capture: true }));

  setInterval(async () => {
    const now = Date.now();

    if (now - lastActivity >= idleMs) {
      endSession("idle");
      return;
    }

    // Active since the last renewal and it's been a while: renew in the background.
    if (lastActivity > lastRenewal && now - lastRenewal >= RENEW_EVERY_MS && !renewing) {
      renewing = true;
      try {
        await authApi.me(); // a 401 here triggers onSessionEnded
      } catch {
        // network blip — try again on the next check
      } finally {
        renewing = false;
      }
    }
  }, CHECK_EVERY_MS);
}
