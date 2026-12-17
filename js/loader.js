// Loading screen: shown on the first page of a visit, not on every click.
(function () {
  const root = document.documentElement;
  const MIN_TIME = 1200;
  const MAX_TIME = 5000;

  try {
    if (sessionStorage.getItem('arulville-visited')) return;
    sessionStorage.setItem('arulville-visited', '1');
  } catch (e) {
    return;
  }

  const start = Date.now();
  let finished = false;
  root.classList.add('is-loading');

  function finish() {
    if (finished) return;
    finished = true;
    root.classList.add('is-loaded');
    setTimeout(function () {
      root.classList.remove('is-loading', 'is-loaded');
    }, 600);
  }

  window.addEventListener('load', function () {
    setTimeout(finish, Math.max(0, MIN_TIME - (Date.now() - start)));
  });

  // Never hold a visitor on a slow connection for longer than this.
  setTimeout(finish, MAX_TIME);
})();
