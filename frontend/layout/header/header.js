// header.js

(function () {
  function initHeader() {
    const nav = document.getElementById("nav");
    const navDrawer = document.getElementById("nav-drawer");
    const navLinks = document.getElementById("nav-links");
    const hamburgerBtn = document.getElementById("hamburger-btn");
    const drawerCloseBtn = document.getElementById("drawer-close-btn");
    const navBackdrop = document.getElementById("nav-backdrop");
    const dropdowns = document.querySelectorAll(".nav__dropdown");

    if (
      !nav ||
      !navDrawer ||
      !navLinks ||
      !hamburgerBtn ||
      nav.dataset.initialized === "true"
    ) {
      return false;
    }

    nav.dataset.initialized = "true";

    const isMobile = () => window.innerWidth <= 1024;

    const setScrolled = () => {
      nav.classList.toggle("scrolled", window.scrollY > 50);
    };

    const closeDropdowns = (except = null) => {
      dropdowns.forEach((dropdown) => {
        if (dropdown !== except) {
          dropdown.classList.remove("is-open");

          const trigger = dropdown.querySelector(".nav__dropdown-trigger");
          trigger?.setAttribute("aria-expanded", "false");
        }
      });
    };

    const closeMenu = () => {
      hamburgerBtn.classList.remove("active");
      navDrawer.classList.remove("open");
      navBackdrop?.classList.remove("open");
      document.body.classList.remove("nav-open");
      hamburgerBtn.setAttribute("aria-expanded", "false");
      closeDropdowns();
    };

    const openMenu = () => {
      hamburgerBtn.classList.add("active");
      navDrawer.classList.add("open");
      navBackdrop?.classList.add("open");
      document.body.classList.add("nav-open");
      hamburgerBtn.setAttribute("aria-expanded", "true");
    };

    // Scroll color change
    window.addEventListener("scroll", setScrolled, { passive: true });
    setScrolled();

    // Hamburger
    hamburgerBtn.addEventListener("click", () => {
      hamburgerBtn.classList.contains("active") ? closeMenu() : openMenu();
    });

    // Dedicated close button inside the drawer header
    drawerCloseBtn?.addEventListener("click", closeMenu);

    // Backdrop
    navBackdrop?.addEventListener("click", closeMenu);

    // Dropdowns
    dropdowns.forEach((dropdown) => {
      const trigger = dropdown.querySelector(".nav__dropdown-trigger");

      trigger?.addEventListener("click", (e) => {
        e.preventDefault();

        const alreadyOpen = dropdown.classList.contains("is-open");

        closeDropdowns(dropdown);

        dropdown.classList.toggle("is-open", !alreadyOpen);
        trigger.setAttribute("aria-expanded", !alreadyOpen ? "true" : "false");
      });

      // Desktop hover
      dropdown.addEventListener("mouseenter", () => {
        if (!isMobile()) {
          closeDropdowns(dropdown);
          dropdown.classList.add("is-open");
          trigger?.setAttribute("aria-expanded", "true");
        }
      });

      dropdown.addEventListener("mouseleave", () => {
        if (!isMobile()) {
          dropdown.classList.remove("is-open");
          trigger?.setAttribute("aria-expanded", "false");
        }
      });
    });

    // Close drawer when normal/dropdown link clicked
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (isMobile()) closeMenu();
      });
    });

    // Click outside dropdown on desktop
    document.addEventListener("click", (e) => {
      if (!isMobile() && !e.target.closest(".nav__dropdown")) {
        closeDropdowns();
      }
    });

    // Escape key
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMenu();
      }
    });

    // Reset mobile state on desktop resize
    window.addEventListener("resize", () => {
      if (!isMobile()) {
        closeMenu();
      }
      setScrolled();
    });

    return true;
  }

  /*====================================
Support Entrepreneurship Popup
====================================*/

  const popup = document.getElementById("comingSoonModal");

  const popupBtn = document.getElementById("supportEntrepreneurshipBtn");

  const popupClose = document.getElementById("comingSoonClose");

  const popupOkay = document.getElementById("comingSoonOkay");

  popupBtn?.addEventListener("click", function (e) {
    e.preventDefault();

    popup.classList.add("show");

    if (isMobile()) {
      closeMenu();
    }
  });

  popupClose?.addEventListener("click", () => {
    popup.classList.remove("show");
  });

  popupOkay?.addEventListener("click", () => {
    popup.classList.remove("show");
  });

  popup?.addEventListener("click", function (e) {
    if (e.target === popup) {
      popup.classList.remove("show");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      popup.classList.remove("show");
    }
  });

  // Try immediately
  if (initHeader()) return;

  // Wait for fetched header HTML
  const waitForHeader = setInterval(() => {
    if (initHeader()) {
      clearInterval(waitForHeader);
    }
  }, 100);

  // Stop checking after 5 seconds
  setTimeout(() => {
    clearInterval(waitForHeader);
  }, 5000);
})();
