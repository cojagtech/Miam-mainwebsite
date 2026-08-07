(function () {
  let currentIndex = 0;
  let galleryImages = [];

  function initGallery() {
    const gallery = document.querySelector(".gallery-images");

    if (!gallery) return;

    // Prevent duplicate initialization
    if (gallery.dataset.initialized === "true") {
      return;
    }

    gallery.dataset.initialized = "true";

    /* =====================================================
       GET ELEMENTS
    ===================================================== */

    galleryImages = Array.from(gallery.querySelectorAll(".gallery-item img"));

    const lightbox = document.getElementById("galleryLightbox");

    const lightboxImage = document.getElementById("lightboxImage");

    const closeButton = document.getElementById("lightboxClose");

    const prevButton = document.getElementById("lightboxPrev");

    const nextButton = document.getElementById("lightboxNext");

    if (
      !galleryImages.length ||
      !lightbox ||
      !lightboxImage ||
      !closeButton ||
      !prevButton ||
      !nextButton
    ) {
      return;
    }

    /* =====================================================
       SHOW IMAGE
    ===================================================== */

    function showImage() {
      const image = galleryImages[currentIndex];

      if (!image) return;

      lightboxImage.src = image.src;

      lightboxImage.alt = image.alt || "MIAM Gallery Image";
    }

    /* =====================================================
       OPEN IMAGE
    ===================================================== */

    galleryImages.forEach((image, index) => {
      image.parentElement.addEventListener("click", function () {
        currentIndex = index;

        showImage();

        lightbox.classList.add("active");

        lightbox.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";
      });
    });

    /* =====================================================
       NEXT IMAGE
    ===================================================== */

    function nextImage() {
      currentIndex++;

      if (currentIndex >= galleryImages.length) {
        currentIndex = 0;
      }

      showImage();
    }

    nextButton.addEventListener("click", nextImage);

    /* =====================================================
       PREVIOUS IMAGE
    ===================================================== */

    function previousImage() {
      currentIndex--;

      if (currentIndex < 0) {
        currentIndex = galleryImages.length - 1;
      }

      showImage();
    }

    prevButton.addEventListener("click", previousImage);

    /* =====================================================
       CLOSE LIGHTBOX
    ===================================================== */

    function closeLightbox() {
      lightbox.classList.remove("active");

      lightbox.setAttribute("aria-hidden", "true");

      document.body.style.overflow = "";

      lightboxImage.src = "";
    }

    closeButton.addEventListener("click", closeLightbox);

    /* =====================================================
       BACKDROP CLICK
    ===================================================== */

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    /* =====================================================
       KEYBOARD CONTROLS
    ===================================================== */

    document.addEventListener("keydown", function (event) {
      if (!lightbox.classList.contains("active")) {
        return;
      }

      if (event.key === "Escape") {
        closeLightbox();
      }

      if (event.key === "ArrowRight") {
        nextImage();
      }

      if (event.key === "ArrowLeft") {
        previousImage();
      }
    });
  }

  /* =====================================================
     WAIT FOR DYNAMIC COMPONENT
  ===================================================== */

  const observer = new MutationObserver(function () {
    if (document.querySelector(".gallery-images")) {
      initGallery();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  /* =====================================================
     INITIAL CHECK
  ===================================================== */

  if (document.readyState !== "loading") {
    initGallery();
  } else {
    document.addEventListener("DOMContentLoaded", initGallery);
  }
})();
