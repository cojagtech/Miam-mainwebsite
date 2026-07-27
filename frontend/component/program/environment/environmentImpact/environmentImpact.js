/* ═══════════════════════════════════════════════════════
   COMPONENT: Environment / Impact
   environmentImpact.js

   Handles:
   1. Re-observing .reveal elements after fetch-injection.
   2. Animated count-up for each .env-impact-stat__num,
      triggered the moment its card scrolls into view.

   NOTE: This script must actually execute on the page.
   If the HTML containing this <script> tag is injected via
   innerHTML (fetch + innerHTML = html), browsers will NOT
   run it automatically. Either:
     a) Re-create the script tag manually in your loader
        (see componentLoader.js), or
     b) Rely on the MutationObserver fallback below, which
        watches for #impact being added to the DOM and runs
        init() automatically once it appears.
   ═══════════════════════════════════════════════════════ */

window.MIAMEnvImpact = (function () {

  function animateCount(el, target, duration) {
    duration = duration || 1600;
    var startTime = null;
    var startVal = 0;

    function step(timestamp) {
      if (startTime === null) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      // easeOutCubic
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.floor(startVal + (target - startVal) * eased);
      el.textContent = current.toLocaleString('en-IN');

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = target.toLocaleString('en-IN');
      }
    }
    window.requestAnimationFrame(step);
  }

  function setupCounters(root) {
    var nums = root.querySelectorAll('.env-impact-stat__num[data-target]');
    if (!nums.length) return;

    if (!('IntersectionObserver' in window)) {
      nums.forEach(function (el) {
        animateCount(el, parseInt(el.getAttribute('data-target'), 10) || 0);
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !entry.target.dataset.counted) {
          entry.target.dataset.counted = 'true';
          var target = parseInt(entry.target.getAttribute('data-target'), 10) || 0;
          animateCount(entry.target, target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    nums.forEach(function (el) { observer.observe(el); });
  }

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

  var initialized = false;

  function init(root) {
    root = root || document.getElementById('impact');
    if (!root) {
      console.warn('[EnvImpact] root element not found');
      return;
    }
    if (initialized) return; // prevent double-init (e.g. observer firing twice)
    initialized = true;

    observeReveals(root);
    setupCounters(root);
  }

  return { init: init };
})();

/* ─────────────────────────────────────────────
   Auto-init logic
   ───────────────────────────────────────────── */

function tryInitEnvImpact() {
  var root = document.getElementById('impact');
  if (root) {
    MIAMEnvImpact.init(root);
    return true;
  }
  return false;
}

// 1. Try immediately — covers the case where #impact already
//    exists by the time this script runs (e.g. direct page load,
//    or loader correctly re-executes scripts after injection).
if (!tryInitEnvImpact()) {

  // 2. Fallback — #impact wasn't found yet, likely because the
  //    HTML hasn't been fetch-injected into the page at this point.
  //    Watch the DOM and init the moment it appears.
  var envImpactObserver = new MutationObserver(function () {
    if (tryInitEnvImpact()) {
      envImpactObserver.disconnect();
    }
  });

  envImpactObserver.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Safety cleanup: stop watching after 15s so it doesn't run forever
  // if the section never loads for some reason.
  setTimeout(function () {
    envImpactObserver.disconnect();
  }, 15000);
}