// navbar.js

document.addEventListener("DOMContentLoaded", () => {
  const nav = document.getElementById("nav");
  const navLinks = document.getElementById("nav-links");
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const navBackdrop = document.getElementById("nav-backdrop");
  const dropdowns = document.querySelectorAll(".nav__dropdown");

  // ==========================
  // Scroll Effect
  // ==========================
  const handleScroll = () => {
    nav?.classList.toggle("scrolled", window.scrollY > 50);
  };

  window.addEventListener("scroll", handleScroll);

  // ==========================
  // Mobile Menu Functions
  // ==========================
  const openMenu = () => {
    hamburgerBtn.classList.add("active");
    navLinks.classList.add("open");
    navBackdrop.classList.add("open");
    document.body.classList.add("nav-open");
    hamburgerBtn.setAttribute("aria-expanded", "true");
  };

  const closeMenu = () => {
    hamburgerBtn.classList.remove("active");
    navLinks.classList.remove("open");
    navBackdrop.classList.remove("open");
    document.body.classList.remove("nav-open");
    hamburgerBtn.setAttribute("aria-expanded", "false");

    dropdowns.forEach((dropdown) => {
      dropdown.classList.remove("is-open");
    });
  };

  // ==========================
  // Hamburger Toggle
  // ==========================
  hamburgerBtn?.addEventListener("click", () => {
    const isOpen = hamburgerBtn.classList.contains("active");

    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  // ==========================
  // Backdrop Click
  // ==========================
  navBackdrop?.addEventListener("click", closeMenu);

  // ==========================
  // Dropdown Toggle
  // ==========================
  dropdowns.forEach((dropdown) => {
    const button = dropdown.querySelector(".nav__link");

    button?.addEventListener("click", (e) => {
      e.preventDefault();

      dropdowns.forEach((otherDropdown) => {
        if (otherDropdown !== dropdown) {
          otherDropdown.classList.remove("is-open");
        }
      });

      dropdown.classList.toggle("is-open");
    });
  });

  // ==========================
  // Dropdown Link Click
  // ==========================
  document.querySelectorAll(".nav__dropdown-link").forEach((link) => {
    link.addEventListener("click", () => {
      dropdowns.forEach((dropdown) => {
        dropdown.classList.remove("is-open");
      });

      if (window.innerWidth <= 1024) {
        closeMenu();
      }
    });
  });

  // ==========================
  // Window Resize
  // ==========================
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1024) {
      closeMenu();
    }
  });

  // Initial Scroll Check
  handleScroll();
});