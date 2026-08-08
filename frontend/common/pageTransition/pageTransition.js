/* ============================================================
   Mïam — global page-load & navigation transitions
   1. Reveals the page (removes the anti-FOUC hide) once fonts +
      the window "load" event are ready, or after a short capped
      fallback so the page never stays hidden if something stalls.
   2. Intercepts same-origin link clicks (nav, buttons, cards) to
      fade the page out before navigating, instead of a hard cut.
   ============================================================ */

(function () {
  var html = document.documentElement;
  var revealed = false;

  function reveal() {
    if (revealed) return;
    revealed = true;
    html.classList.remove("mm-preload");
    html.style.visibility = "";
    html.classList.add("mm-loaded");
  }

  // Reveal once the window has fully loaded (images, components, etc.)
  window.addEventListener("load", reveal);

  // Also reveal as soon as fonts are ready, if load already happened first
  if (window.document.fonts && window.document.fonts.ready) {
    window.document.fonts.ready.then(reveal);
  }

  // Hard cap: never leave the page invisible for more than ~1s,
  // e.g. if a component fetch stalls on a slow connection.
  setTimeout(reveal, 1000);

  // Restore visibility instantly if the page is served from bfcache
  window.addEventListener("pageshow", function (event) {
    html.classList.remove("mm-fade-out");
    reveal();
  });

  // Smooth fade-out on internal navigation (links, nav items, cards, buttons wrapped in <a>)
  document.addEventListener(
    "click",
    function (event) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      var link = event.target.closest && event.target.closest("a[href]");
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;

      var href = link.getAttribute("href");
      if (
        !href ||
        href.charAt(0) === "#" ||
        href.indexOf("mailto:") === 0 ||
        href.indexOf("tel:") === 0 ||
        href.indexOf("javascript:") === 0
      ) {
        return;
      }

      var url;
      try {
        url = new URL(href, window.location.href);
      } catch (err) {
        return;
      }

      // Let same-page anchors and cross-origin links behave normally
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.hash) return;

      event.preventDefault();
      html.classList.add("mm-fade-out");
      window.setTimeout(function () {
        window.location.href = url.href;
      }, 160);
    },
    true,
  );
})();
