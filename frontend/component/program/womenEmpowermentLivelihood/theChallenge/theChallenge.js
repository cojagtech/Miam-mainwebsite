/* ════════════════════════════════════════════════════
   WOMEN EMPOWERMENT — THE CHALLENGE SECTION JS
   Part of: program/womenEmpowermentLivelihood/theChallenge/
   Handles scroll-reveal for the problem cards.
   ════════════════════════════════════════════════════ */

(function () {
  'use strict';

  function initChallengeReveal() {
    var section = document.getElementById('why-we-started');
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
      { threshold: 0.15 }
    );

    section.querySelectorAll('.reveal').forEach(function (el) {
      observer.observe(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChallengeReveal);
  } else {
    initChallengeReveal();
  }
})();