/* ════════════════════════════════════════════════════
   WOMEN EMPOWERMENT — OUR PROGRAMME SECTION JS
   Part of: program/womenEmpowermentLivelihood/ourProgramme/
   Handles: scroll-reveal, initiative card interactions,
            and modal open/close behaviour.
   ════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Scroll reveal ── */
  function initProgrammeReveal() {
    var section = document.getElementById('initiatives');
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
      { threshold: 0.12 }
    );

    section.querySelectorAll('.reveal').forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ── Modal helpers ── */
  function openModal(overlay) {
    overlay.classList.add('we-modal-overlay--visible');
    document.body.classList.add('we-modal-open');
    var modal = overlay.querySelector('.we-modal');
    if (modal) modal.focus();
  }

  function closeModal(overlay) {
    overlay.classList.remove('we-modal-overlay--visible');
    document.body.classList.remove('we-modal-open');
  }

  function initModalHandlers() {
    // Close buttons
    document.querySelectorAll('.we-modal__close').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var overlay = btn.closest('.we-modal-overlay');
        if (overlay) closeModal(overlay);
      });
    });

    // Backdrop click
    document.querySelectorAll('.we-modal-overlay').forEach(function (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeModal(overlay);
      });
    });

    // Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.we-modal-overlay--visible').forEach(closeModal);
      }
    });
  }

  /* ── Init ── */
  function init() {
    initProgrammeReveal();
    initModalHandlers();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();