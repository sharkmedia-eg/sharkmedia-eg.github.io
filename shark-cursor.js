/* Shark cursor. Everything you may want to change lives here. */
var SHARK_CURSOR = {
  variant: 'b',                     /* 'b' = the shark IS the cursor, 'a' = the shark rides beside the normal cursor */
  size: 40,                         /* px, the width of the shark */
  img: '/img/shark-mark-white.svg'   /* من جذر الموقع، علشان يشتغل من أي عمق زي /en/ */
};

(function () {
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine || 'ontouchstart' in window) return;      /* never on touch devices */

  var q = new URLSearchParams(location.search);
  var variant = (q.get('cur') || SHARK_CURSOR.variant).toLowerCase() === 'b' ? 'b' : 'a';

  var el = document.createElement('div');
  el.id = 'shark-cur';
  el.setAttribute('aria-hidden', 'true');
  var img = document.createElement('img');
  img.src = SHARK_CURSOR.img;
  img.alt = '';
  el.appendChild(img);
  document.body.appendChild(el);

  if (variant === 'b') document.documentElement.classList.add('shark-only');

  var sz = Math.min(64, Math.max(24, parseInt(q.get('sz') || String(SHARK_CURSOR.size), 10) || SHARK_CURSOR.size));
  el.style.width = sz + 'px';
  el.style.height = (sz * 0.573) + 'px';
  var W = sz, H = sz * 0.573, AY = 0.48;  /* size, and nose height as a fraction of the box */
  var tx = 0, ty = 0, x = 0, y = 0;       /* target and eased position */
  var ang = 0, tAng = 0, seen = false, last = 0, phase = 0;

  function measure() {
    var r = el.getBoundingClientRect();
    W = r.width || W; H = r.height || H;
  }
  window.__setSharkSize = function (px) {
    sz = Math.min(64, Math.max(24, px));
    el.style.width = sz + 'px'; el.style.height = (sz * 0.573) + 'px';
    W = sz; H = sz * 0.573;
  };
  measure();
  window.addEventListener('resize', measure);

  var raf = 0;
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    if (!seen) { seen = true; x = tx; y = ty; el.classList.add('on'); }
    start();
  }, { passive: true });

  function frame(now) {
    raf = 0;
    if (!seen) return;            /* nothing to follow until the pointer has moved once */
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    if (seen) {
      var k = 1 - Math.exp(-dt / 0.055);          /* ~55ms lag: the body trails the nose */
      var px = x, py = y;
      x += (tx - x) * k;
      y += (ty - y) * k;
      var vx = (x - px) / dt, vy = (y - py) / dt;
      var sp = Math.hypot(vx, vy);
      if (sp > 60) tAng = Math.atan2(vy, vx) * 180 / Math.PI;   /* aim at the direction of travel */
      else tAng *= 0.90;                                        /* drift back to level when still */
      ang += (tAng - ang) * (1 - Math.exp(-dt / 0.09));
      phase += dt;
      var a = ang, flip = 1;
      if (a > 90) { a -= 180; flip = -1; }        /* keep the shark upright when heading left */
      else if (a < -90) { a += 180; flip = -1; }
      var sway = Math.sin(phase * 5.2) * 2.6 * (sp > 60 ? 1 : 0.45);
      el.style.transform = 'translate3d(' + (x - W) + 'px,' + (y - H * AY) + 'px,0) rotate(' +
        (a + sway).toFixed(2) + 'deg) scaleY(' + flip + ')';
      /* settled: park the loop until the pointer moves again (it used to run at 60fps forever) */
      if (Math.abs(tx - x) < 0.15 && Math.abs(ty - y) < 0.15 && Math.abs(tAng - ang) < 0.15) { last = 0; return; }
    }
    raf = requestAnimationFrame(frame);
  }
  start();

  window.__sharkVariant = variant;
  window.__setSharkVariant = function (v) {
    document.documentElement.classList.toggle('shark-only', v === 'b');
    variant = v === 'b' ? 'b' : 'a';
  };
})();
