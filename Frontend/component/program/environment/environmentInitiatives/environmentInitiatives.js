/* ═══════════════════════════════════════════════════════
   COMPONENT: Environment / Initiatives
   environmentInitiatives.js
   ═══════════════════════════════════════════════════════ */

window.MIAMEnvInitiatives = (function () {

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
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    items.forEach(function (el) { observer.observe(el); });
  }

  function init(root) {
    root = root || document.getElementById('initiatives');
    if (!root) {
      console.warn('[EnvInitiatives] root element not found');
      return;
    }
    observeReveals(root);
  }

  return { init: init };
})();
