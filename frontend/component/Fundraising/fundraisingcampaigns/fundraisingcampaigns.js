(function () {
  "use strict";

  function animateFill(fillEl) {
    if (!fillEl || fillEl.dataset.animated === "true") return;
    var target = parseFloat(fillEl.getAttribute("data-target") || "0");
    fillEl.dataset.animated = "true";

    var card = fillEl.closest(".fundraising-card");
    var percentText = card ? card.querySelector("[data-percent-text]") : null;

    requestAnimationFrame(function () {
      fillEl.style.width = target + "%";
    });

    if (percentText) {
      var duration = 1400;
      var startTime = null;
      function step(ts) {
        if (!startTime) startTime = ts;
        var progress = Math.min((ts - startTime) / duration, 1);
        percentText.textContent = (target * progress).toFixed(1);
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }

  function observeAll(fills) {
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              animateFill(entry.target.querySelector(".fundraising-card__bar-fill"));
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.3 }
      );
      fills.forEach(function (fill) {
        var track = fill.closest(".fundraising-card__bar-track");
        if (track) observer.observe(track);
      });
    } else {
      fills.forEach(animateFill);
    }
  }

  function tryInit(attemptsLeft) {
    var fills = document.querySelectorAll(".fundraising-card__bar-fill");
    if (!fills.length) {
      if (attemptsLeft > 0) {
        setTimeout(function () {
          tryInit(attemptsLeft - 1);
        }, 200);
      }
      return;
    }
    observeAll(Array.prototype.slice.call(fills));
  }

  document.addEventListener("DOMContentLoaded", function () {
    tryInit(25); // retry for ~5s while the component loads in asynchronously
  });
})();
