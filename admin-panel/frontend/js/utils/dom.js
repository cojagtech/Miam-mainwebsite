export { escapeHtml } from "./escapeHtml.js";
export const qs = (selector, root = document) => root.querySelector(selector);

// Shows a button's spinner and blocks double submits while `task` runs.
export async function withBusy(button, task) {
  button.disabled = true;
  button.classList.add("is-busy");
  button.setAttribute("aria-busy", "true");
  try {
    return await task();
  } finally {
    button.disabled = false;
    button.classList.remove("is-busy");
    button.removeAttribute("aria-busy");
  }
}

export function setFieldError(input, message) {
  const error = document.getElementById(`${input.id}-error`);
  if (error) error.textContent = message || "";
  if (message) {
    input.setAttribute("aria-invalid", "true");
    if (error) input.setAttribute("aria-describedby", error.id);
  } else {
    input.removeAttribute("aria-invalid");
  }
}
