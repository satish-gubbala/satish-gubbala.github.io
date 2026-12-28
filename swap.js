// Runs in <head>. When you open a tool, its picture on the card grows into the picture on its page (and back).
// Browsers without this feature just open the page normally.
(() => {
  const path = (url) => new URL(url, location.href).pathname.replace(/index\.html$/, '');
  const picture = (url) => {
    const link = [...document.querySelectorAll('[data-work]')].find((a) => path(a.href) === path(url));
    return link && link.closest('.card, .next').querySelector('img');
  };
  const pair = (img) => {
    document.querySelectorAll('img[style*="view-transition-name"]').forEach((i) => { i.style.viewTransitionName = ''; });
    if (!img) return;
    const cover = document.querySelector('.cover');
    if (cover) cover.style.viewTransitionName = 'none';
    img.style.viewTransitionName = 'cover';
  };
  addEventListener('pageswap', (e) => {
    if (e.viewTransition && e.activation) pair(picture(e.activation.entry.url));
  });
  addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    document.documentElement.classList.add('arrive');
    const from = window.navigation && navigation.activation && navigation.activation.from;
    if (!from) return;
    pair(picture(from.url));
    e.viewTransition.finished.finally(() => pair(null));
  });
})();
