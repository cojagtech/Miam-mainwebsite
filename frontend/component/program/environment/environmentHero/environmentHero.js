/* ═══════════════════════════════════════════════════════
   COMPONENT: Environment / Hero
   environmentHero.js

   Re-observes its own .reveal elements after the hero
   partial is fetched and injected into #env-hero-placeholder,
   so the staggered text/CTA reveal animation actually fires.
   ═══════════════════════════════════════════════════════ */


window.MIAMEnvHero = (function () {

  function observeReveals(root) {
    var items = root.querySelectorAll(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  function init(root) {
    root = root || document.getElementById("env-hero");

    if (!root) {
      console.warn("[EnvHero] root element not found");
      return;
    }

    // Reveal Animation
    observeReveals(root);
  }

  // Read More — bound once, via event delegation on document.
  // This works no matter when/how the hero markup gets injected
  // (fetch + innerHTML, direct include, late DOM insertion, etc.)
  // and no matter whether init() ever gets called by the parent page.
  if (!window.__envHeroReadMoreBound) {
    window.__envHeroReadMoreBound = true;

    document.addEventListener("click", function (e) {
      const readBtn = e.target.closest("#readMoreBtn");
      if (!readBtn) return;

      const wrapper = readBtn.closest(".hks-hero__read-more") || document;
      const moreContent = wrapper.querySelector("#moreContent");
      if (!moreContent) return;

      moreContent.classList.toggle("active");
      readBtn.textContent = moreContent.classList.contains("active")
        ? "Read Less"
        : "Read More";
    });
  }

  return {
    init: init
  };

})();

// Auto-init if the hero is already present on the page by the time
// this script runs (covers the case where nothing calls init() manually).
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", function () {
    window.MIAMEnvHero.init();
  });
} else {
  window.MIAMEnvHero.init();
}