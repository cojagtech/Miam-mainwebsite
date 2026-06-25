/**
 * achievement.js
 * Handles the "View More / View Less" toggle for award cards.
 * Self-initialises on DOMContentLoaded (or immediately if DOM is already ready).
 */
(function () {
  function initAwardsToggle() {
    var btn     = document.getElementById("awardsToggleBtn");
    var card9   = document.getElementById("awardCard9");

    if (!btn || !card9) return;

    btn.addEventListener("click", function () {
      var isVisible = card9.classList.toggle("is-visible");
      btn.textContent = isVisible ? "View Less" : "View More";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAwardsToggle);
  } else {
    initAwardsToggle();
  }
})();
