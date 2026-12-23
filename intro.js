/* Site entrance: the shark first, then the page. */
(function () {
  var el = document.getElementById('intro');
  var root = document.documentElement;
  if (!el) { root.classList.add('intro-done'); return; }
  var seen = false;
  try {
    seen = sessionStorage.getItem('smIntro') === '1';
    sessionStorage.setItem('smIntro', '1');
  } catch (e) {}
  if (seen || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    if (el.parentNode) el.parentNode.removeChild(el);
    root.classList.add('intro-done');
    return;
  }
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


/* the sea moves: the ground drifts like water while the page scrolls */
(function () {
  try {
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (rm.matches) return;
    var root = document.documentElement;
    var sea = document.querySelector('.sea') || root;   /* vars land on the sea layer only */
    var keys = ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'];
    var cur = { x1: 0, y1: 0, x2: 0, y2: 0, x3: 0, y3: 0 };
    var raf = 0;
    function want(y) {
      return {
        x1: Math.sin(y / 820) * 32,
        y1: -y * 0.05 + Math.sin(y / 900) * 7,
        x2: Math.sin(y / 640 + 1.15) * 44,
        y2: -((y * 0.14) % 46),
        x3: Math.sin(y / 560 + 2.2) * 22,
        y3: -Math.min(y * 0.32, 260) + Math.sin(y / 700 + 0.6) * 9
      };
    }
    var lastT = 0;
    function frame(now) {
      if (now && now - lastT < 32) { raf = requestAnimationFrame(frame); return; }
      lastT = now || 0;
      var y = window.pageYOffset || root.scrollTop || 0;
      var t = want(y), moving = false;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], d = t[k] - cur[k];
        if (Math.abs(d) > 0.12) { moving = true; }
        cur[k] += d * 0.085;
      }
      sea.style.setProperty('--x1', cur.x1.toFixed(1) + 'px');
      sea.style.setProperty('--d1', cur.y1.toFixed(1) + 'px');
      sea.style.setProperty('--x2', cur.x2.toFixed(1) + 'px');
      sea.style.setProperty('--d2', cur.y2.toFixed(1) + 'px');
      sea.style.setProperty('--x3', cur.x3.toFixed(1) + 'px');
      sea.style.setProperty('--d3', cur.y3.toFixed(1) + 'px');
      raf = moving ? requestAnimationFrame(frame) : 0;
    }
    function kick() { if (!raf) { raf = requestAnimationFrame(frame); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    kick();
  } catch (e) {}
})();

/* pricing card details */
(function () {
  var btns = document.querySelectorAll('.price-more');
  if (!btns.length) return;
  function panel(b) { return document.getElementById(b.getAttribute('aria-controls')); }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var p = panel(b); if (!p) return;
      var open = b.getAttribute('aria-expanded') === 'true';
      p.hidden = open;
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      b.classList.remove('is-nudge'); void b.offsetWidth; b.classList.add('is-nudge');
    });
  });
})();

/* service cards: same nudge as the price arrows, then follow the link */
(function () {
  var links = document.querySelectorAll('.service .more');
  if (!links.length) return;
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      var href = a.getAttribute('href');
      if (!href) return;
      e.preventDefault();
      a.classList.remove('is-nudge'); void a.offsetWidth; a.classList.add('is-nudge');
      var go = function () { window.location.href = href; };
      a.addEventListener('animationend', go, { once: true });
      setTimeout(go, 600);
    });
  });
})();
