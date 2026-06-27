/* ═══════════════════════════════════════════════════════
   COMPONENT: Environment / Challenges
   environmentChallenges.js

   Because this section's HTML is fetched and injected into
   the page at runtime (see environment.html loader), any
   global IntersectionObserver that ran on DOMContentLoaded
   will have missed these .reveal elements. This component
   re-observes its own subtree after injection.
   ═══════════════════════════════════════════════════════ */

window.MIAMEnvChallenges = (function () {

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
    root = root || document.getElementById('challenges');
    if (!root) {
      console.warn('[EnvChallenges] root element not found');
      return;
    }
    observeReveals(root);
  }

  return { init: init };
})();
