// whereWeWork.js — self-contained scroll-reveal for this component
// (runs its own IntersectionObserver since the component is injected
// asynchronously by componentLoader.js, after the page's global reveal
// script has already scanned the DOM)
(function () {
  var section = document.getElementById("where-we-work");
  if (!section) return;

  var revealEls = section.querySelectorAll(".reveal");

  if (window.matchMedia("(max-width:768px)").matches || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.1 },
  );

  revealEls.forEach(function (el) {
    io.observe(el);
  });
})();
