// Frontend/js/componentLoader.js

async function loadComponent(url, placeholderId, position = "replace") {
    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Component not found: ${url}`);
        }

        const html = await response.text();
        const placeholder = document.getElementById(placeholderId);

        if (!placeholder) return;

        const temp = document.createElement("div");
        temp.innerHTML = html;

        const scripts = temp.querySelectorAll("script");

        if (position === "replace") {
            placeholder.replaceWith(...temp.childNodes);
        } else {
            placeholder.innerHTML = "";
            placeholder.append(...temp.childNodes);
        }

        scripts.forEach((oldScript) => {
            const newScript = document.createElement("script");

            if (oldScript.src) {
                newScript.src = oldScript.src;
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