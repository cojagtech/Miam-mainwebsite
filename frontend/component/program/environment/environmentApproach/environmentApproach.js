/* ═══════════════════════════════════════════════════════
   COMPONENT: Environment / Approach
   environmentApproach.js

   Because this section's HTML is fetched and injected into
   the page at runtime (see environment.html loader), any
   global IntersectionObserver that ran on DOMContentLoaded
   will have missed these .reveal elements. This component
   re-observes its own subtree after injection.
   ═══════════════════════════════════════════════════════ */

window.MIAMEnvApproach = (function () {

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
    root = root || document.getElementById('approach');
    if (!root) {
      console.warn('[EnvApproach] root element not found');
      return;
    }
    observeReveals(root);

    // Safety net: if for any reason the observer never fires (e.g. element
    // already in view but observer set up a tick late, or environment
    // quirks), force everything visible after a short delay so the section
    // is never left blank.
    setTimeout(function () {
      root.querySelectorAll('.reveal:not(.is-visible)').forEach(function (el) {
        el.classList.add('is-visible');
      });
    }, 1200);
  }

  // Auto-init: works whether this file is loaded standalone (direct <script>
  // tag on a plain page) or injected later by a host loader that calls
  // MIAMEnvApproach.init() itself — calling init() twice is harmless.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }

  return { init: init };
})();
