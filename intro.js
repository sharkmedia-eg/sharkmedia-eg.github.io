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


/* sea depth: the ground layers move at different rates while the page scrolls */
(function () {
  try {
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (rm.matches) return;
    var root = document.documentElement, raf = 0, last = -1;
    function tick() {
      raf = 0;
      var y = window.pageYOffset || root.scrollTop || 0;
      if (y === last) return;
      last = y;
      root.style.setProperty('--d1', (-y * 0.05).toFixed(1) + 'px');
      root.style.setProperty('--d2', (-(y * 0.14) % 46).toFixed(1) + 'px');
      root.style.setProperty('--d3', (-Math.min(y * 0.32, 260)).toFixed(1) + 'px');
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(tick); }
    window.addEventListener('scroll', onScroll, { passive: true });
    tick();
  } catch (e) {}
})();

/* pricing card details */
(function () {
  var btns = document.querySelectorAll('.price-more');
  if (!btns.length) return;
  function panel(b) { return document.getElementById(b.getAttribute('aria-controls')); }
  function closeOthers(except) {
    btns.forEach(function (b) {
      if (b === except) return;
      var p = panel(b); if (p) p.hidden = true;
      b.setAttribute('aria-expanded', 'false');
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var p = panel(b); if (!p) return;
      var open = b.getAttribute('aria-expanded') === 'true';
      closeOthers(b);
      p.hidden = open;
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });
})();
