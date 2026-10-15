(function () {
    // Hide once the real page structure (header/sections/footer markup) is
    // in the DOM, instead of waiting for window "load" - which would hold
    // the loader until every image on the page finishes downloading.
    var isFinished = false;

    function hide() {
        if (isFinished) return;
        isFinished = true;
        var loader = document.querySelector('.loader');
        if (!loader) return;
        requestAnimationFrame(() => {
            loader.classList.add('loader--hidden');
            setTimeout(() => {
                loader.remove();
            }, 400); // matches loader--hidden CSS transition duration
        });
    }

    function whenComponentsReady() {
        if (window.waitForComponents) {
            window.waitForComponents().then(hide);
        } else {
            document.addEventListener('DOMContentLoaded', function () {
                setTimeout(function () {
                    if (window.waitForComponents) {
                        window.waitForComponents().then(hide);
                    } else {
                        hide();
                    }
                }, 150);
            });
        }
    }

    whenComponentsReady();

    // Safety net: never block the user longer than ~1.2 seconds.
    setTimeout(hide, 1200);
})();
