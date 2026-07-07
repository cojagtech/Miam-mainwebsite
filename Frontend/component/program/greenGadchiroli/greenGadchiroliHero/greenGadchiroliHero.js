/* ════════════════════════════════════════════════════
   WOMEN EMPOWERMENT — HERO SECTION JS
   Part of: program/womenEmpowermentLivelihood/womenEmpowermentHero/
   No interactive behaviour needed for the hero section.
   Reveal animation is handled by the shared IntersectionObserver
   in women-empowerment.js (or inline below for standalone use).
   ════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /**
   * Initialise scroll-reveal for .reveal elements inside the hero.
   * Safe to call multiple times — skips already-observed elements.
   */
  function initHeroReveal() {
    if (!('IntersectionObserver' in window)) {
      // Fallback: show all immediately
      document.querySelectorAll('.we-hero .reveal').forEach(function (el) {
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
      { threshold: 0.15 }
    );

    document.querySelectorAll('.we-hero .reveal').forEach(function (el) {
      observer.observe(el);
    });
  }

  // Run after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeroReveal);
  } else {
    initHeroReveal();
  }
})();