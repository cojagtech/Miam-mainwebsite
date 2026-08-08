window.addEventListener("load", () => {
    const loader = document.getElementById("top-loader");
    if (!loader) return;

    // Hide as soon as the page has actually finished loading instead of
    // forcing a fixed multi-second wait — keeps the loader honest and fast.
    requestAnimationFrame(() => {
        loader.classList.add("hide");
    });
});
