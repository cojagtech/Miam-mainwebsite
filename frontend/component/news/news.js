document
  .querySelectorAll(".card")
  .forEach((c) =>
    c.addEventListener("mouseenter", () => (c.style.cursor = "pointer")),
  );
