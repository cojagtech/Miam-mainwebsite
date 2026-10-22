// admin-panel/frontend/js/components/toast.js

let container = null;

function ensureContainer() {
  if (!container || !document.body.contains(container)) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  return container;
}

export function showToast(message, type = "info", durationMs = 3500) {
  const c = ensureContainer();

  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;

  const iconName =
    type === "success" ? "check_circle" : type === "error" ? "error_outline" : "info";

  toast.innerHTML = `
    <span class="material-icons-outlined toast__icon">${iconName}</span>
    <div class="toast__content"></div>
    <button class="toast__close" aria-label="Close notification" type="button">
      <span class="material-icons-outlined" style="font-size: 18px;">close</span>
    </button>
  `;

  // Plain text only: messages often contain server or user text.
  toast.querySelector(".toast__content").textContent = message;

  const closeBtn = toast.querySelector(".toast__close");
  const dismiss = () => {
    toast.style.animation = "toastOut 0.2s forwards";
    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 200);
  };

  closeBtn.addEventListener("click", dismiss);

  c.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(dismiss, durationMs);
  }

  return toast;
}

export const toast = {
  success: (msg, dur) => showToast(msg, "success", dur),
  error: (msg, dur) => showToast(msg, "error", dur || 5000),
  info: (msg, dur) => showToast(msg, "info", dur),
};
