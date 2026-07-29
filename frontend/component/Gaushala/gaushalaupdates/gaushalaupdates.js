(function () {
  "use strict";

  document.addEventListener("click", function (e) {
    var tab = e.target.closest(".gaushala-updates__tab");
    if (!tab) return;

    var wrapper = tab.closest(".gaushala-updates");
    if (!wrapper) return;

    var targetName = tab.getAttribute("data-tab");

    wrapper.querySelectorAll(".gaushala-updates__tab").forEach(function (t) {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");

    wrapper.querySelectorAll(".gaushala-updates__panel").forEach(function (p) {
      p.classList.toggle("is-active", p.getAttribute("data-panel") === targetName);
    });
  });
})();
