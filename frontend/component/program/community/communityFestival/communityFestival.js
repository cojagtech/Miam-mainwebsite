function initFestivalCarousel() {
  const carousel = document.querySelector(".festival-carousel");

  // Prevent multiple initialization
  if (!carousel || carousel.dataset.initialized === "true") return;

  carousel.dataset.initialized = "true";

  /* ==========================================================
     FESTIVAL DATA
     Each festival maps to a folder under BASE and lists the
     photos it contains. To add/remove a photo, just add/remove
     its number in the `photos` array (files are 1.jpg, 2.jpg …).
  ========================================================== */
  const BASE = "/frontend/assets/image/community/festival";

  const festivals = [
    { name: "Holi",             folder: "holi",        photos: [1, 2, 3] },
    { name: "Adivasi Day",      folder: "adivasi",     photos: [1, 2, 3] },
    { name: "Ganesh Chaturthi", folder: "ganpati",     photos: [1, 2] },
    { name: "Navratri",         folder: "navratri",    photos: [1, 2, 3, 4, 5] },
    { name: "Diwali",           folder: "diwali",      photos: [1, 2, 3, 4] },
    { name: "Christmas",        folder: "christmas",   photos: [1, 2, 3, 4] },
  ];

  const dotsWrap = document.querySelector(".festival-dots");
  const festivalItems = document.querySelectorAll(".festival-item");
  const prevBtn = document.querySelector(".festival-prev");
  const nextBtn = document.querySelector(".festival-next");

  let currentFestival = 0;
  let currentPhoto = 0;
  let slides = [];
  let dots = [];
  let countEl = null;
  let autoPlay;

  // Build the image URL, then resolve it against the site root that
  // componentLoader.js detected (e.g. "/miam/"). Images are injected by JS
  // after the loader runs, so they miss its automatic [src] rewriting — we
  // resolve here so paths work whether the site is served at the domain root
  // or from a sub-folder (XAMPP, cPanel, GitHub Pages).
  function photoSrc(festival, number) {
    const url = `${BASE}/${festival.folder}/${number}.jpg`;
    return typeof miamResolvePath === "function" ? miamResolvePath(url) : url;
  }

  /* Render the photo slides + dots for the selected festival */
  function loadFestival(index) {
    currentFestival = index;
    currentPhoto = 0;

    const festival = festivals[index];

    // Slides
    carousel.innerHTML =
      festival.photos
        .map(
          (number, i) => `
        <div class="festival-slide${i === 0 ? " active" : ""}">
          <div class="festival-name">${festival.name}</div>
          <img
            src="${photoSrc(festival, number)}"
            alt="${festival.name} celebration ${i + 1}"
            loading="lazy"
          />
        </div>`
        )
        .join("") +
      `<div class="festival-count"></div>`;

    slides = carousel.querySelectorAll(".festival-slide");
    countEl = carousel.querySelector(".festival-count");

    // Dots (one per photo)
    dotsWrap.innerHTML = festival.photos
      .map((_, i) => `<span class="festival-dot${i === 0 ? " active" : ""}"></span>`)
      .join("");

    dots = dotsWrap.querySelectorAll(".festival-dot");

    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => {
        showPhoto(i);
        restartAutoPlay();
      });
    });

    // Highlight the selected festival in the left list
    festivalItems.forEach((item) => item.classList.remove("active"));
    if (festivalItems[index]) festivalItems[index].classList.add("active");

    showPhoto(0);
  }

  /* Show a photo within the current festival */
  function showPhoto(index) {
    if (!slides.length) return;

    if (index >= slides.length) index = 0;
    if (index < 0) index = slides.length - 1;

    slides.forEach((slide) => slide.classList.remove("active"));
    dots.forEach((dot) => dot.classList.remove("active"));

    slides[index].classList.add("active");
    if (dots[index]) dots[index].classList.add("active");

    if (countEl) countEl.textContent = `${index + 1} / ${slides.length}`;

    currentPhoto = index;
  }

  function nextPhoto() {
    showPhoto(currentPhoto + 1);
  }

  function prevPhoto() {
    showPhoto(currentPhoto - 1);
  }

  /* Festival selection — changes festival on click */
  festivalItems.forEach((item, index) => {
    item.addEventListener("click", () => {
      loadFestival(index);
      restartAutoPlay();
    });
  });

  nextBtn.addEventListener("click", () => {
    nextPhoto();
    restartAutoPlay();
  });

  prevBtn.addEventListener("click", () => {
    prevPhoto();
    restartAutoPlay();
  });

  /* Auto scroll through the current festival's photos */
  function startAutoPlay() {
    autoPlay = setInterval(nextPhoto, 2500);
  }

  function stopAutoPlay() {
    clearInterval(autoPlay);
  }

  function restartAutoPlay() {
    stopAutoPlay();
    startAutoPlay();
  }

  carousel.addEventListener("mouseenter", stopAutoPlay);
  carousel.addEventListener("mouseleave", startAutoPlay);

  // Mobile Swipe
  let touchStartX = 0;
  let touchEndX = 0;

  carousel.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });

  carousel.addEventListener("touchend", (e) => {
    touchEndX = e.changedTouches[0].screenX;

    if (touchStartX - touchEndX > 60) {
      nextPhoto();
      restartAutoPlay();
    }

    if (touchEndX - touchStartX > 60) {
      prevPhoto();
      restartAutoPlay();
    }
  });

  loadFestival(0);
  startAutoPlay();
}

// Make it globally available
window.initFestivalCarousel = initFestivalCarousel;
