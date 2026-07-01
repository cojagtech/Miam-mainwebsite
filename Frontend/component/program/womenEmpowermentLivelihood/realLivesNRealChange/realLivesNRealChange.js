/* ════════════════════════════════════════════════════
   WOMEN EMPOWERMENT — REAL LIVES N REAL CHANGE JS
   Part of: program/womenEmpowermentLivelihood/realLivesNRealChange/
   Handles: carousel prev/next/dot navigation + reveal.
   ════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Carousel ── */
  function initStoriesCarousel() {
    var track   = document.getElementById('we-stories-track');
    var prevBtn = document.getElementById('we-prev');
    var nextBtn = document.getElementById('we-next');
    var dotsWrap = document.getElementById('we-dots');

    if (!track || !prevBtn || !nextBtn || !dotsWrap) return;

    var cards     = track.querySelectorAll('.we-story-card');
    var dots      = dotsWrap.querySelectorAll('.we-dot');
    var total     = cards.length;
    var current   = 0;
    var autoTimer = null;

    function goTo(idx) {
      current = (idx + total) % total;
      track.style.transform = 'translateX(-' + (current * 100) + '%)';
      dots.forEach(function (d, i) {
        d.classList.toggle('we-dot--active', i === current);
      });
    }

    prevBtn.addEventListener('click', function () {
      goTo(current - 1);
      resetAuto();
    });

    nextBtn.addEventListener('click', function () {
      goTo(current + 1);
      resetAuto();
    });

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        goTo(parseInt(dot.dataset.idx, 10));
        resetAuto();
      });
    });

    /* Swipe support */
    var touchStartX = 0;
    track.addEventListener('touchstart', function (e) {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    track.addEventListener('touchend', function (e) {
      var diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) {
        goTo(diff > 0 ? current + 1 : current - 1);
        resetAuto();
      }
    }, { passive: true });

    /* Auto-advance */
    function startAuto() {
      autoTimer = setInterval(function () { goTo(current + 1); }, 6000);
    }
    function resetAuto() {
      clearInterval(autoTimer);
      startAuto();
    }

    startAuto();
  }

  /* ── Reveal ── */
  function initStoriesReveal() {
    var section = document.getElementById('stories');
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

  /* ── Init ── */
  function init() {
    initStoriesCarousel();
    initStoriesReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();