// frontend/js/componentLoader.js  (hardened v3)
// Works at domain root, in any sub-folder, XAMPP, cPanel, GitHub Pages.
// Detects the site root from this script's own URL, with fallbacks,
// and retries every candidate until the component actually loads.

var MIAM_ROOT = null;   // confirmed working root, cached after first success
var MIAM_PREFIX = null; // confirmed working "<root>frontend/" prefix

var MIAM_SCRIPT_ROOT = (function () {
    try {
        var s = document.currentScript && document.currentScript.src;
        if (s) {
            var i = s.toLowerCase().indexOf("/frontend/js/componentloader.js");
            if (i >= 0) {
                var a = document.createElement("a");
                a.href = s.slice(0, i + 1);
                return a.pathname; // path-only root, e.g. "/miam02/"
            }
        }
    } catch (e) { }
    return null;
})();

function miamRootCandidates() {
    var roots = [];
    if (MIAM_ROOT) roots.push(MIAM_ROOT);
    if (MIAM_SCRIPT_ROOT) roots.push(MIAM_SCRIPT_ROOT);
    var p = window.location.pathname;
    var i = p.toLowerCase().indexOf("/frontend/");
    if (i >= 0) roots.push(p.slice(0, i + 1));
    roots.push("/");
    // de-duplicate, keep order
    return roots.filter(function (r, idx) { return roots.indexOf(r) === idx; });
}

function miamTail(u) {
    // returns path after "frontend/" (handles \ and case), or null
    u = String(u).replace(/\\/g, "/");
    var m = u.match(/^\/?frontend\//i);
    return m ? u.slice(m[0].length) : null;
}

function miamResolvePath(u) {
    var tail = miamTail(u);
    if (tail === null) return u;
    if (MIAM_PREFIX) return MIAM_PREFIX + tail;
    var root = MIAM_ROOT || miamRootCandidates()[0] || "/";
    return root + "frontend/" + tail;
}

async function miamFetchComponent(url) {
    var tail = miamTail(url);
    var candidates = [];
    if (tail !== null) {
        miamRootCandidates().forEach(function (r) {
            candidates.push(r + "frontend/" + tail);
            candidates.push(r + "frontend/" + tail); // case fallback for Linux servers
        });
    } else {
        candidates.push(url);
    }
    var lastErr = null;
    for (var i = 0; i < candidates.length; i++) {
        try {
            var resp = await fetch(candidates[i]);
            if (resp.ok) {
                if (tail !== null && MIAM_PREFIX === null) {
                    // remember the exact prefix that worked, e.g. "/miam02/frontend/"
                    var c = candidates[i];
                    var idx = c.toLowerCase().lastIndexOf("frontend/");
                    if (idx >= 0) {
                        MIAM_PREFIX = c.slice(0, idx + 9); // includes "frontend/" as spelled on server
                        MIAM_ROOT = c.slice(0, idx) || "/";
                    }
                }
                return resp;
            }
            lastErr = new Error("HTTP " + resp.status + " for " + candidates[i]);
        } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error("Component not found: " + url);
}

// Tracks every in-flight loadComponent() call so the page loader can know
// when real content (header/sections/footer markup) has actually landed in
// the DOM, instead of guessing or waiting for every image to finish.
var MIAM_PENDING_COMPONENTS = [];
window.waitForComponents = function () {
    return Promise.all(MIAM_PENDING_COMPONENTS);
};

function loadComponent(url, placeholderId, position = "replace") {
    var p = miamLoadComponentInner(url, placeholderId, position);
    MIAM_PENDING_COMPONENTS.push(p);
    return p;
}

async function miamLoadComponentInner(url, placeholderId, position = "replace") {
    try {
        const response = await miamFetchComponent(url);
        const html = await response.text();
        const placeholder = document.getElementById(placeholderId);
        if (!placeholder) return;

        const temp = document.createElement("div");
        temp.innerHTML = html;

        // Re-point every site-root reference inside the fragment
        temp.querySelectorAll("[src], [href], [poster]").forEach(function (el) {
            ["src", "href", "poster"].forEach(function (attr) {
                var v = el.getAttribute(attr);
                if (v && miamTail(v) !== null) {
                    el.setAttribute(attr, miamResolvePath(v));
                }
            });
        });

        const scripts = temp.querySelectorAll("script");

        if (position === "replace") {
            placeholder.replaceWith(...temp.childNodes);
        } else {
            placeholder.innerHTML = "";
            placeholder.append(...temp.childNodes);
        }

        scripts.forEach(function (oldScript) {
            const newScript = document.createElement("script");
            const rawSrc = oldScript.getAttribute("src");
            if (rawSrc) {
                newScript.src = miamResolvePath(rawSrc);
            } else {
                newScript.textContent = oldScript.textContent;
            }
            if (oldScript.type) newScript.type = oldScript.type;
            document.body.appendChild(newScript);
            oldScript.remove();
        });
    } catch (error) {
        console.error("Error loading " + url + ":", error);
    }
}