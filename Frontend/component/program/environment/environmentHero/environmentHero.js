/* ═══════════════════════════════════════════════════════
   COMPONENT: Environment / Hero
   environmentHero.js

   Re-observes its own .reveal elements after the hero
   partial is fetched and injected into #env-hero-placeholder,
   so the staggered text/CTA reveal animation actually fires.
   ═══════════════════════════════════════════════════════ */

window.MIAMEnvHero = (function () {

  function observeReveals(root) {
    var items = root.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    items.forEach(function (el) { observer.observe(el); });
  }

  function init(root) {
    root = root || document.getElementById('env-hero');
    if (!root) {
      console.warn('[EnvHero] root element not found');
      return;
    }
    // Hero is above the fold on load, so reveal immediately rather
    // than waiting for a scroll-triggered intersection.
    observeReveals(root);
  }

  return { init: init };
})();
