window.addEventListener("load", () => {
    const loader = document.getElementById("top-loader");

    setTimeout(() => {
        loader.classList.add("hide");
    }, 3000);
});