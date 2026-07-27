/* ════════════════════════════════════════════════════
   WOMEN EMPOWERMENT — OUR IMPACT SECTION JS
   Part of: program/womenEmpowermentLivelihood/ourImpact/
   Handles: scroll-reveal for impact stat cards.
   ════════════════════════════════════════════════════ */

(function () {
  'use strict';

  function initImpactReveal() {
    var section = document.getElementById('impact');
    if (!section) return;

    if (!('IntersectionObserver' in window)) {
      section.querySelectorAll('.reveal').forEach(function (el) {
        el.classList.add('revealed');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    section.querySelectorAll('.reveal').forEach(function (el) {
      observer.observe(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImpactReveal);
  } else {
    initImpactReveal();
  }
})();