(function () {

  function initGallery() {

    const gallery = document.querySelector(".miam-gallery");

    if (!gallery) return;

    if (gallery.dataset.initialized === "true") {
      return;
    }

    gallery.dataset.initialized = "true";


    /* =====================================================
       VIEW MORE / VIEW LESS
    ===================================================== */

    const viewMoreButtons =
      gallery.querySelectorAll(".gallery-view-more");


    viewMoreButtons.forEach(function (button) {

      button.addEventListener("click", function () {

        const subtopic =
          button.closest(".gallery-subtopic");

        if (!subtopic) return;

        const hiddenCards =
          subtopic.querySelectorAll(
            ".gallery-card.is-hidden"
          );


        /* ===============================
           SHOW CARDS
        =============================== */

        if (hiddenCards.length > 0) {

          hiddenCards.forEach(function (card) {

            card.classList.remove("is-hidden");

          });

          button.textContent = "View Less";

        }


        /* ===============================
           HIDE CARDS
        =============================== */

        else {

          const cards =
            subtopic.querySelectorAll(".gallery-card");

          cards.forEach(function (card, index) {

            if (index >= 3) {

              card.classList.add("is-hidden");

            }

          });

          button.textContent = "View More";

        }

      });

    });


    /* =====================================================
       LIGHTBOX
    ===================================================== */

    const galleryImages =
      Array.from(
        gallery.querySelectorAll(".gallery-card img")
      );


    const lightbox =
      document.getElementById("galleryLightbox");

    const lightboxImage =
      document.getElementById("lightboxImage");

    const closeButton =
      document.getElementById("lightboxClose");

    const prevButton =
      document.getElementById("lightboxPrev");

    const nextButton =
      document.getElementById("lightboxNext");


    if (
      !lightbox ||
      !lightboxImage ||
      !closeButton ||
      !prevButton ||
      !nextButton
    ) {
      return;
    }


    let currentIndex = 0;


    /* =====================================================
       SHOW IMAGE
    ===================================================== */

    function showImage() {

      const image =
        galleryImages[currentIndex];

      if (!image) return;

      lightboxImage.src = image.src;

      lightboxImage.alt =
        image.alt || "MIAM Gallery Image";

    }


    /* =====================================================
       OPEN IMAGE
    ===================================================== */

    galleryImages.forEach(
      function (image, index) {

        image.parentElement.addEventListener(
          "click",
          function () {

            currentIndex = index;

            showImage();

            lightbox.classList.add("active");

            lightbox.setAttribute(
              "aria-hidden",
              "false"
            );

            document.body.style.overflow =
              "hidden";

          }
        );

      }
    );


    /* =====================================================
       NEXT
    ===================================================== */

    function nextImage() {

      currentIndex++;

      if (
        currentIndex >=
        galleryImages.length
      ) {

        currentIndex = 0;

      }

      showImage();

    }


    nextButton.addEventListener(
      "click",
      nextImage
    );


    /* =====================================================
       PREVIOUS
    ===================================================== */

    function previousImage() {

      currentIndex--;

      if (currentIndex < 0) {

        currentIndex =
          galleryImages.length - 1;

      }

      showImage();

    }


    prevButton.addEventListener(
      "click",
      previousImage
    );


    /* =====================================================
       CLOSE
    ===================================================== */

    function closeLightbox() {

      lightbox.classList.remove(
        "active"
      );

      lightbox.setAttribute(
        "aria-hidden",
        "true"
      );

      document.body.style.overflow = "";

      lightboxImage.src = "";

    }


    closeButton.addEventListener(
      "click",
      closeLightbox
    );


    /* =====================================================
       BACKDROP CLICK
    ===================================================== */

    lightbox.addEventListener(
      "click",
      function (event) {

        if (
          event.target === lightbox
        ) {

          closeLightbox();

        }

      }
    );


    /* =====================================================
       KEYBOARD
    ===================================================== */

    document.addEventListener(
      "keydown",
      function (event) {

        if (
          !lightbox.classList.contains(
            "active"
          )
        ) {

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

      }
    );

  }


  /* =======================================================
     SUPPORT DYNAMIC COMPONENT LOADING
  ======================================================== */

  const observer =
    new MutationObserver(function () {

      if (
        document.querySelector(
          ".miam-gallery"
        )
      ) {

        initGallery();

      }

    });


  observer.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );


  /* =======================================================
     INITIAL CHECK
  ======================================================== */

  if (
    document.readyState !==
    "loading"
  ) {

    initGallery();

  } else {

    document.addEventListener(
      "DOMContentLoaded",
      initGallery
    );

  }

})();
