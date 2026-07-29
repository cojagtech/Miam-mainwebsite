(function () {
  "use strict";

  function animateFill(fillEl) {
    if (!fillEl || fillEl.dataset.animated === "true") return;
    var target = parseFloat(fillEl.getAttribute("data-target") || "0");
    var percentText = document.querySelector("[data-percent-text]");
    fillEl.dataset.animated = "true";

    requestAnimationFrame(function () {
      fillEl.style.width = target + "%";
    });

    if (percentText) {
      var start = 0;
      var duration = 1400;
      var startTime = null;
      function step(ts) {
        if (!startTime) startTime = ts;
        var progress = Math.min((ts - startTime) / duration, 1);
        var current = (start + (target - start) * progress).toFixed(1);
        percentText.textContent = current;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }

  function tryInit(attemptsLeft) {
    var track = document.querySelector(".gaushala-progress__bar-track");
    var fill = document.querySelector(".gaushala-progress__bar-fill");

    if (!track || !fill) {
      if (attemptsLeft > 0) {
        setTimeout(function () {
          tryInit(attemptsLeft - 1);
        }, 200);
      }
      return;
    }

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              animateFill(fill);
              observer.disconnect();
            }
          });
        },
        { threshold: 0.3 }
      );
      observer.observe(track);
    } else {
      animateFill(fill);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    tryInit(25); // retry for ~5s while the component loads in asynchronously
  });
})();
