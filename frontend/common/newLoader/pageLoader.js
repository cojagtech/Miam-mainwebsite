/* ═══════════════════════════════════════════════════════════════════════════
   PAGE LOADER — pageLoader.js
   Load this as the FIRST <script> in <head> (no defer / async).
   ═══════════════════════════════════════════════════════════════════════════ */


(function () {
    "use strict";

    /* ── 1. Lock scroll immediately ── */
    document.documentElement.classList.add("is-loading");

    /* ── 2. Inject loader HTML as first child of <body> ── */
    var loaderHTML = [
        '<div id="page-loader">',
        '  <div class="loader-bar" id="loader-bar"></div>',
        '  <div class="loader-hero">',

        '    <!-- Left skeleton content -->',
        '    <div class="loader-hero__left">',
        '      <div class="skel skel-tag"></div>',
        '      <div class="skel skel-h1-a"></div>',
        '      <div class="skel skel-h1-b"></div>',
        '      <div class="skel skel-sub"></div>',
        '      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-top:0.75rem">',
        '        <div class="skel skel-p-a"></div>',
        '        <div class="skel skel-p-b"></div>',
        '        <div class="skel skel-p-c"></div>',
        '        <div class="skel skel-p-d"></div>',
        '      </div>',
        '      <div class="skel-pills">',
        '        <div class="skel skel-pill"></div>',
        '        <div class="skel skel-pill"></div>',
        '        <div class="skel skel-pill"></div>',
        '      </div>',
        '      <div class="skel-ctas">',
        '        <div class="skel skel-btn-a"></div>',
        '        <div class="skel skel-btn-b"></div>',
        '      </div>',
        '    </div>',

        '    <!-- Right image skeleton -->',
        '    <div class="loader-hero__right">',
        '      <div class="skel"></div>',
        '    </div>',

        '  </div>',
        '</div>'
    ].join("\n");

    /* Insert as soon as body is available */
    function inject() {
        if (!document.body) {
            requestAnimationFrame(inject);
            return;
        }
        document.body.insertAdjacentHTML("afterbegin", loaderHTML);
        document.body.classList.add("is-loading");
        startProgress();
    }

    inject();

    /* ── 3. Fake progress bar ── */
    var bar;
    var currentProgress = 0;
    var progressTimer;

    function startProgress() {
        bar = document.getElementById("loader-bar");
        if (!bar) return;

        /* Move quickly to 30 %, then slow down to simulate waiting for network */
        setProgress(30, 400);

        progressTimer = setInterval(function () {
            if (currentProgress < 70) {
                /* Slow crawl between 30–70 % while images are loading */
                setProgress(currentProgress + (Math.random() * 6), 600);
            } else if (currentProgress < 85) {
                setProgress(currentProgress + (Math.random() * 2), 800);
            }
            /* Stalls near 85 % and waits for window.load to finish it */
        }, 700);
    }

    function setProgress(pct, duration) {
        currentProgress = Math.min(pct, 99);
        if (!bar) return;
        bar.style.transition = "width " + (duration || 300) + "ms ease";
        bar.style.width = currentProgress + "%";
    }

    /* ── 4. Finish + hide on window load ── */
    function finishLoader() {
        clearInterval(progressTimer);

        /* Rush bar to 100 % */
        setProgress(100, 300);

        /* After bar reaches 100, fade the whole overlay out */
        setTimeout(function () {
            var loader = document.getElementById("page-loader");
            if (loader) {
                loader.classList.add("loader-done");
            }
            document.body.classList.remove("is-loading");
            document.documentElement.classList.remove("is-loading");

            /* Remove from DOM after fade completes (0.45 s transition in CSS) */
            setTimeout(function () {
                if (loader && loader.parentNode) {
                    loader.parentNode.removeChild(loader);
                }
            }, 500);
        }, 350);
    }

    /* ── 4. Finish + hide once real page structure is in the DOM ──
       Deliberately does NOT wait for window "load" (every image/video on
       the page fully downloaded) - that could hold the skeleton for
       several seconds. Instead it waits for the actual header/section/
       footer markup to be injected (componentsLoaded), then lets images
       load in place underneath, same as any normal web page. */
    var componentsLoaded = false;
    var isFinished = false;

    function triggerFinish() {
        if (isFinished) return;
        if (componentsLoaded) {
            isFinished = true;
            finishLoader();
        }
    }

    /* Track component loader */
    function checkComponentsReady() {
        if (window.waitForComponents) {
            window.waitForComponents().then(function () {
                componentsLoaded = true;
                triggerFinish();
            });
        } else {
            // If componentLoader.js hasn't executed yet, check after DOMContentLoaded
            if (document.readyState === "interactive" || document.readyState === "complete") {
                setTimeout(function () {
                    if (window.waitForComponents) {
                        window.waitForComponents().then(function () {
                            componentsLoaded = true;
                            triggerFinish();
                        });
                    } else {
                        componentsLoaded = true;
                        triggerFinish();
                    }
                }, 150);
            } else {
                document.addEventListener("DOMContentLoaded", function () {
                    setTimeout(function () {
                        if (window.waitForComponents) {
                            window.waitForComponents().then(function () {
                                componentsLoaded = true;
                                triggerFinish();
                            });
                        } else {
                            componentsLoaded = true;
                            triggerFinish();
                        }
                    }, 150);
                });
            }
        }
    }

    checkComponentsReady();
    triggerFinish();

    /* Safety net: never block the user longer than ~1.2 seconds,
       even if a component fetch stalls on a slow connection. */
    setTimeout(function () {
        if (!isFinished) {
            isFinished = true;
            finishLoader();
        }
    }, 1200);

})();