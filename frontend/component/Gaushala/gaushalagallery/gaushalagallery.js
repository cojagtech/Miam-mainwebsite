(function () {
  "use strict";

  document.addEventListener("click", function (e) {
    var filterBtn = e.target.closest(".gaushala-gallery__filter");
    if (!filterBtn) return;

    var wrapper = filterBtn.closest(".gaushala-gallery");
    if (!wrapper) return;

    var filter = filterBtn.getAttribute("data-filter");

    wrapper.querySelectorAll(".gaushala-gallery__filter").forEach(function (b) {
      b.classList.remove("is-active");
    });
    filterBtn.classList.add("is-active");

    var items = wrapper.querySelectorAll(".gaushala-gallery__item");
    var visibleCount = 0;

    items.forEach(function (item) {
      var matches = filter === "all" || item.getAttribute("data-category") === filter;
      item.hidden = !matches;
      if (matches) visibleCount++;
    });

    var emptyMsg = wrapper.querySelector(".gaushala-gallery__empty");
    if (emptyMsg) emptyMsg.hidden = visibleCount > 0;
  });
})();
