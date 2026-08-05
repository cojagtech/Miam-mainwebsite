function initFestivalCarousel() {
  const carousel = document.querySelector(".festival-carousel");

  // Prevent multiple initialization
  if (!carousel || carousel.dataset.initialized === "true") return;

  carousel.dataset.initialized = "true";

  const slides = carousel.querySelectorAll(".festival-slide");
  const dots = document.querySelectorAll(".festival-dot");
  const festivalItems = document.querySelectorAll(".festival-item");
  const prevBtn = document.querySelector(".festival-prev");
  const nextBtn = document.querySelector(".festival-next");

  let current = 0;
  let autoPlay;

  function showSlide(index) {
    if (index >= slides.length) index = 0;
    if (index < 0) index = slides.length - 1;

    slides.forEach((slide) => slide.classList.remove("active"));

    dots.forEach((dot) => dot.classList.remove("active"));

    festivalItems.forEach((item) => item.classList.remove("active"));

    slides[index].classList.add("active");
    dots[index].classList.add("active");
    festivalItems[index].classList.add("active");

    current = index;
  }

  function nextSlide() {
    showSlide(current + 1);
  }

  function prevSlide() {
    showSlide(current - 1);
  }

  nextBtn.addEventListener("click", () => {
    nextSlide();
    restartAutoPlay();
  });

  prevBtn.addEventListener("click", () => {
    prevSlide();
    restartAutoPlay();
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      showSlide(index);
      restartAutoPlay();
    });
  });

  festivalItems.forEach((item, index) => {
    item.addEventListener("click", () => {
      showSlide(index);

      restartAutoPlay();
    });
  });

  function startAutoPlay() {
    autoPlay = setInterval(nextSlide, 2500);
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
      nextSlide();
      restartAutoPlay();
    }

    if (touchEndX - touchStartX > 60) {
      prevSlide();
      restartAutoPlay();
    }
  });

  showSlide(0);
  startAutoPlay();
}

// Make it globally available
window.initFestivalCarousel = initFestivalCarousel;
