window.addEventListener('load', () => {
    const loader = document.querySelector('.loader');
    if (!loader) return;

    setTimeout(() => {
        loader.classList.add('loader--hidden');

        setTimeout(() => {
            loader.remove();
        }, 400); // CSS transition complete hone ke baad remove
    }, 3000); // 3 seconds visible
});