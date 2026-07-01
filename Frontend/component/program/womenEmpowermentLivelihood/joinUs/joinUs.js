/* ════════════════════════════════════════════════════
   WOMEN EMPOWERMENT — JOIN US / CTA BAND JS
   Part of: program/womenEmpowermentLivelihood/joinUs/
   Handles: scroll-reveal for the CTA band.
   ════════════════════════════════════════════════════ */

(function () {
  'use strict';

  function initJoinUsReveal() {
    var section = document.getElementById('partner');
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
    document.addEventListener('DOMContentLoaded', initJoinUsReveal);
  } else {
    initJoinUsReveal();
  }
})();