// Login / sign-up page: email -> 6-digit code -> into the app.

import { authApi } from "./api/auth.api.js";
import { ROUTES } from "./config/config.js";
import { redirectIfLoggedIn } from "./core/authGuard.js";
import { qs, setFieldError, withBusy } from "./utils/dom.js";

const TEXT = {
  login: {
    title: "Welcome back",
    subtitle: "Enter your email and we'll send you a 6-digit code.",
  },
  signup: {
    title: "Create your account",
    subtitle: "Tell us who you are and we'll email you a 6-digit code to confirm it's you.",
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIGNUP_REDIRECT_DELAY_MS = 3000;

const el = {
  tabs: [qs("#tab-login"), qs("#tab-signup")],
  panel: qs("#auth-panel"),
  title: qs("#auth-title"),
  subtitle: qs("#auth-subtitle"),
  alert: qs("#alert"),
  requestForm: qs("#request-form"),
  nameField: qs("#name-field"),
  name: qs("#name"),
  email: qs("#email"),
  requestSubmit: qs("#request-submit"),
  verifyForm: qs("#verify-form"),
  sentEmail: qs("#sent-email"),
  changeEmail: qs("#change-email"),
  otp: qs("#otp"),
  verifySubmit: qs("#verify-submit"),
  resend: qs("#resend"),
  resendTimer: qs("#resend-timer"),
};

const state = { mode: "login", email: "", name: "", resendTimerId: null };

// ── Alerts ────────────────────────────────────────────────────────────────
function showAlert(message, { tone = "error", action } = {}) {
  el.alert.replaceChildren(document.createTextNode(message));
  el.alert.className = `alert alert--${tone}`;
  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "link";
    button.textContent = action.label;
    button.addEventListener("click", action.onClick);
    el.alert.append(button);
  }
  el.alert.hidden = false;
}

function clearMessages() {
  el.alert.hidden = true;
  [el.name, el.email, el.otp].forEach((input) => setFieldError(input, ""));
}

// Puts server field errors (path "body.email") next to the matching inputs.
function showFieldErrors(errors) {
  const inputs = { "body.name": el.name, "body.email": el.email, "body.otp": el.otp };
  let shown = false;
  for (const { path, message } of errors) {
    if (inputs[path]) {
      setFieldError(inputs[path], message);
      shown = true;
    }
  }
  return shown;
}

// ── Mode (login / sign-up) and step (request / verify) ───────────────────
function setMode(mode, { keepEmail = true } = {}) {
  state.mode = mode;
  el.tabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active) el.panel.setAttribute("aria-labelledby", tab.id);
  });
  el.title.textContent = TEXT[mode].title;
  el.subtitle.textContent = TEXT[mode].subtitle;
  el.nameField.hidden = mode !== "signup";
  el.requestSubmit.textContent = mode === "signup" ? "Send sign-up code" : "Send login code";
  if (!keepEmail) el.email.value = "";
  history.replaceState(null, "", mode === "signup" ? "#signup" : "#login");
  showRequestStep();
}

function showRequestStep() {
  stopResendTimer();
  clearMessages();
  el.verifyForm.hidden = true;
  el.requestForm.hidden = false;
}

function showVerifyStep(resendInSeconds) {
  clearMessages();
  el.requestForm.hidden = true;
  el.verifyForm.hidden = false;
  el.sentEmail.textContent = state.email;
  el.otp.value = "";
  el.otp.focus();
  startResendTimer(resendInSeconds);
}

// ── Resend countdown ──────────────────────────────────────────────────────
function stopResendTimer() {
  clearInterval(state.resendTimerId);
  state.resendTimerId = null;
  el.resendTimer.textContent = "";
}

function startResendTimer(seconds) {
  stopResendTimer();
  let left = seconds;
  const tick = () => {
    if (left <= 0) {
      stopResendTimer();
      el.resend.disabled = false;
      return;
    }
    el.resend.disabled = true;
    el.resendTimer.textContent = `(in ${left}s)`;
    left -= 1;
  };
  tick();
  state.resendTimerId = setInterval(tick, 1000);
}

// ── API calls ─────────────────────────────────────────────────────────────
function sendCode() {
  return state.mode === "signup"
    ? authApi.requestSignupOtp(state.name, state.email)
    : authApi.requestLoginOtp(state.email);
}

function handleRequestError(err) {
  if (err.status === 409) {
    showAlert("User already exists.", {
      action: { label: "Log in instead", onClick: () => setMode("login") },
    });
    return;
  }
  if (err.status === 404 && state.mode === "login") {
    showAlert("No account found for this email.", {
      action: { label: "Sign up instead", onClick: () => setMode("signup") },
    });
    return;
  }
  if (err.details.code === "ACCESS_PENDING") {
    showRequestStep();
    showAlert("Your account is waiting for approval by the super admin. You'll be able to log in once it's approved.", {
      tone: "info",
    });
    return;
  }
  if (err.status === 429 && !el.verifyForm.hidden && err.details.retryAfter) {
    startResendTimer(err.details.retryAfter);
  }
  if (!showFieldErrors(err.errors)) showAlert(err.message);
}

function validateRequestForm() {
  let valid = true;
  if (state.mode === "signup" && state.name.length < 2) {
    setFieldError(el.name, "Enter your full name");
    valid = false;
  }
  if (!EMAIL_PATTERN.test(state.email)) {
    setFieldError(el.email, "Enter a valid email address");
    valid = false;
  }
  if (!valid) (state.mode === "signup" && state.name.length < 2 ? el.name : el.email).focus();
  return valid;
}

// ── Event handlers ────────────────────────────────────────────────────────
el.requestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessages();
  state.name = el.name.value.trim();
  state.email = el.email.value.trim().toLowerCase();
  if (!validateRequestForm()) return;

  await withBusy(el.requestSubmit, async () => {
    try {
      const { data } = await sendCode();
      showVerifyStep(data.resendInSeconds);
    } catch (err) {
      handleRequestError(err);
    }
  });
});

el.verifyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessages();
  const otp = el.otp.value.trim();
  if (!/^\d{6}$/.test(otp)) {
    setFieldError(el.otp, "Enter the 6-digit code from the email");
    el.otp.focus();
    return;
  }

  await withBusy(el.verifySubmit, async () => {
    try {
      if (state.mode === "signup") {
        // New accounts wait for the super admin's approval, so send them to the website.
        const { data } = await authApi.verifySignup(state.email, otp);
        el.verifyForm.hidden = true;
        showAlert("Account created! The super admin will review it. Taking you to the website…", {
          tone: "success",
        });
        setTimeout(() => window.location.replace(data.redirectTo), SIGNUP_REDIRECT_DELAY_MS);
        return;
      }
      await authApi.verifyLogin(state.email, otp);
      window.location.replace(ROUTES.APP);
    } catch (err) {
      if (err.status === 409 || err.details.code === "ACCESS_PENDING") return handleRequestError(err);
      if (!showFieldErrors(err.errors)) setFieldError(el.otp, err.message);
      // The code is used up — let them ask for a new one straight away.
      if (/request a new code/i.test(err.message)) startResendTimer(0);
      el.otp.select();
    }
  });
});

el.otp.addEventListener("input", () => {
  el.otp.value = el.otp.value.replace(/\D/g, "").slice(0, 6);
  setFieldError(el.otp, "");
  if (el.otp.value.length === 6) el.verifyForm.requestSubmit();
});

el.resend.addEventListener("click", async () => {
  clearMessages();
  el.resend.disabled = true;
  try {
    const { data } = await sendCode();
    showAlert("A new code is on its way.", { tone: "success" });
    startResendTimer(data.resendInSeconds);
    el.otp.value = "";
    el.otp.focus();
  } catch (err) {
    handleRequestError(err);
    if (!state.resendTimerId) el.resend.disabled = false;
  }
});

el.changeEmail.addEventListener("click", () => {
  showRequestStep();
  el.email.focus();
});

el.tabs.forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const other = el.tabs.find((t) => t !== tab);
    other.focus();
    setMode(other.dataset.mode);
  });
});

// Why the person landed here (set by the app when it ends a session).
const REASONS = {
  idle: ["You were logged out after a period of inactivity. Log in again with a new code.", "info"],
  ended: ["Your session has ended. Log in again with a new code.", "info"],
  revoked: ["Your access to the admin panel has been removed by the super admin.", "error"],
  logout: ["You've been logged out.", "success"],
};

// ── Start ─────────────────────────────────────────────────────────────────
setMode(window.location.hash === "#signup" ? "signup" : "login");

const reason = REASONS[new URLSearchParams(window.location.search).get("reason")];
if (reason) showAlert(reason[0], { tone: reason[1] });

redirectIfLoggedIn();
