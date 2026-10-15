(function () {
  "use strict";

  document.addEventListener("click", function (e) {
    var question = e.target.closest(".gaushala-faq__question");
    if (!question) return;

    var item = question.closest(".gaushala-faq__item");
    if (!item) return;

    var isOpen = item.classList.contains("is-open");

    // Close all items in this FAQ list (single-open accordion)
    var list = item.closest(".gaushala-faq__list");
    if (list) {
      list.querySelectorAll(".gaushala-faq__item").forEach(function (i) {
        i.classList.remove("is-open");
        var btn = i.querySelector(".gaushala-faq__question");
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    }

    if (!isOpen) {
      item.classList.add("is-open");
      question.setAttribute("aria-expanded", "true");
    }
  });
})();
