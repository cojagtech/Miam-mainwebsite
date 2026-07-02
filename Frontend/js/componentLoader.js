// Frontend/js/componentLoader.js

function uniqueValues(values) {
    return values.filter((value, index) => value !== null && value !== undefined && values.indexOf(value) === index);
}

function getFrontendBaseCandidates() {
    const pathname = window.location.pathname.replace(/\\/g, '/');
    const match = pathname.match(/^(.*?\/Frontend)(?:\/|$)/);
    const currentBase = match ? match[1] : '';

    return uniqueValues([
        currentBase,
        '/Miam-mainwebsite/Frontend',
        '/Frontend',
        '',
    ]);
}

function getFrontendSuffix(pathname) {
    const normalizedPath = pathname.replace(/\\/g, '/');
    const match = normalizedPath.match(/(?:^|\/)(?:Miam-mainwebsite\/)?Frontend(\/.*)$/);
    return match ? match[1] : null;
}

function getFrontendUrlCandidates(url) {
    if (!url) return [];

    const normalizedUrl = url.replace(/\\/g, '/');
    if (
        normalizedUrl.startsWith('data:') ||
        normalizedUrl.startsWith('blob:') ||
        normalizedUrl.startsWith('#') ||
        /^mailto:|^tel:|^https?:\/\//i.test(normalizedUrl)
    ) {
        return [normalizedUrl];
    }

    let parsedUrl = null;
    try {
        parsedUrl = new URL(normalizedUrl, window.location.href);
    } catch (error) {
        parsedUrl = null;
    }

    const pathname = parsedUrl ? parsedUrl.pathname.replace(/\\/g, '/') : normalizedUrl;
    const suffix = getFrontendSuffix(pathname);

    if (!suffix) return [normalizedUrl];

    return uniqueValues(getFrontendBaseCandidates().map((base) => `${base}${suffix}`));
}

function applyFallbackUrl(element, attrName, url) {
    const candidates = getFrontendUrlCandidates(url);
    if (!candidates.length) return;

    let candidateIndex = 0;

    const setCandidate = () => {
        element.setAttribute(attrName, candidates[candidateIndex]);
    };

    setCandidate();

    if (candidates.length > 1) {
        element.addEventListener('error', () => {
            candidateIndex += 1;
            if (candidateIndex < candidates.length) {
                setCandidate();
            }
        });
    }
}

function applyBestUrl(element, attrName, url) {
    const candidates = getFrontendUrlCandidates(url);
    if (candidates.length) {
        element.setAttribute(attrName, candidates[0]);
    }
}

async function loadComponent(url, placeholderId, position = "replace") {
    try {
        const componentCandidates = getFrontendUrlCandidates(new URL(url, window.location.href).pathname || url);
        let response = null;

        for (const candidate of componentCandidates) {
            response = await fetch(candidate);
            if (response.ok) {
                break;
            }
        }

        if (!response || !response.ok) {
            throw new Error(`Component not found: ${url}`);
        }

        let html = await response.text();
        const placeholder = document.getElementById(placeholderId);

        if (!placeholder) return;

        const temp = document.createElement("div");
        temp.innerHTML = html;

        const styles = temp.querySelectorAll('link[rel="stylesheet"]');
        const scripts = temp.querySelectorAll("script");
        const images = temp.querySelectorAll('img[src]');
        const pathElements = temp.querySelectorAll('a[href], source[src], video[poster]');

        styles.forEach((oldLink) => {
            const href = oldLink.getAttribute("href");
            if (!href) return;

            const hrefCandidates = getFrontendUrlCandidates(href);
            const alreadyLoaded = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some((existingLink) =>
                hrefCandidates.includes(existingLink.getAttribute("href")) || hrefCandidates.includes(existingLink.href)
            );

            if (alreadyLoaded) return;

            const newLink = document.createElement("link");
            newLink.rel = "stylesheet";
            applyFallbackUrl(newLink, 'href', href);
            document.head.appendChild(newLink);
            oldLink.remove();
        });

        images.forEach((image) => {
            const src = image.getAttribute('src');
            if (src) {
                applyFallbackUrl(image, 'src', src);
            }
        });

        pathElements.forEach((element) => {
            ['href', 'src', 'poster'].forEach((attrName) => {
                const value = element.getAttribute(attrName);
                if (value) {
                    applyBestUrl(element, attrName, value);
                }
            });
        });

        if (position === "replace") {
            placeholder.replaceWith(...temp.childNodes);
        } else {
            placeholder.innerHTML = "";
            placeholder.append(...temp.childNodes);
        }

        scripts.forEach((oldScript) => {
            const newScript = document.createElement("script");

            if (oldScript.src) {
                applyFallbackUrl(newScript, 'src', oldScript.src);
            } else {
                newScript.textContent = oldScript.textContent;
            }

            if (oldScript.type) {
                newScript.type = oldScript.type;
            }

            document.body.appendChild(newScript);
            oldScript.remove();
        });
    } catch (error) {
        console.error(`Error loading ${url}:`, error);
    }
}    
