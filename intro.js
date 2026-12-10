/* Site entrance: the shark first, then the page. */
(function () {
  var el = document.getElementById('intro');
  var root = document.documentElement;
  if (!el) { root.classList.add('intro-done'); return; }
  root.classList.add('intro-on');
  var done = false;
  function out() {
    if (done) return;
    done = true;
    el.classList.add('is-out');
    root.classList.add('intro-done');
    setTimeout(function () {
      root.classList.remove('intro-on');
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 750);
  }
  setTimeout(out, 1450);
  window.addEventListener('wheel', out, { passive: true, once: true });
  window.addEventListener('touchstart', out, { passive: true, once: true });
})();
