(function () {
  "use strict";

  function initVideoGallery() {

    const gallery = document.querySelector(".miam-video-gallery");

    if (!gallery) {
      return;
    }

    if (gallery.dataset.initialized === "true") {
      return;
    }

    gallery.dataset.initialized = "true";


    const cards = gallery.querySelectorAll(".video-card");

    if (!cards.length) {
      return;
    }


    cards.forEach((card) => {

      const image = card.querySelector(".video-card__image");

      const button = card.querySelector(".video-card__button");

      if (!image || !button) {
        return;
      }


      /* Make image area clickable */

      image.addEventListener("click", () => {

        const videoUrl = button.getAttribute("href");

        if (videoUrl) {

          window.open(
            videoUrl,
            "_blank",
            "noopener,noreferrer"
          );

        }

      });


      /* Accessibility */

      image.setAttribute("role", "button");

      image.setAttribute(
        "tabindex",
        "0"
      );


      image.addEventListener("keydown", (event) => {

        if (
          event.key === "Enter" ||
          event.key === " "
        ) {

          event.preventDefault();

          const videoUrl =
            button.getAttribute("href");

          if (videoUrl) {

            window.open(
              videoUrl,
              "_blank",
              "noopener,noreferrer"
            );

          }

        }

      });

    });

  }


  /* =====================================================
     INITIAL LOAD
  ====================================================== */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initVideoGallery
    );

  } else {

    initVideoGallery();

  }


  /* =====================================================
     DYNAMIC COMPONENT SUPPORT
  ====================================================== */

  const observer = new MutationObserver(() => {

    initVideoGallery();

  });


  observer.observe(document.body, {

    childList: true,

    subtree: true

  });

})();