/* inner pages: no hero logo to land on, so the splash is a short curtain only */
(function () {
  var root = document.documentElement;
  if (root.classList.contains('no-splash')) return;
  if (!document.querySelector('.hero-logo img')) root.classList.add('no-target');
})();

/* living shark: the approved silhouette sampled into a spine and driven by a travelling wave */
(function () {
  var root = document.documentElement;
  if (root.classList.contains('no-splash') || root.classList.contains('no-target')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var splash = document.querySelector('.splash');
  var host = document.getElementById('hdShark');
  if (!splash || !host) return;
  var NS = 'http://www.w3.org/2000/svg';

  /* 1. split the approved paths into subpaths and sample them */
  var originals = [].slice.call(host.querySelectorAll('path'));
  /* one rendered path per original path: the subpaths must stay together so the
     even-odd holes (the shark's eye) survive the wave displacement */
  var groups = [], items = [], minX = 1e9, maxX = -1e9;
  originals.forEach(function (p) {
    var pieces = [];
    p.getAttribute('d').split(/(?=M)/).forEach(function (piece) { if (piece.trim()) pieces.push(piece); });
    var vis = document.createElementNS(NS, 'path');
    vis.setAttribute('fill-rule', 'evenodd');
    host.appendChild(vis);
    var grp = { el: vis, items: [] };
    pieces.forEach(function (d) {
      var tmp = document.createElementNS(NS, 'path');
      tmp.setAttribute('d', d);
      tmp.setAttribute('visibility', 'hidden');
      host.appendChild(tmp);
      var len = tmp.getTotalLength();
      var n = Math.max(48, Math.round(len / 2.4));
      var pts = new Float32Array(n * 2);
      for (var i = 0; i < n; i++) {
        var pt = tmp.getPointAtLength(len * i / n);
        pts[i * 2] = pt.x; pts[i * 2 + 1] = pt.y;
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
      }
      host.removeChild(tmp);
      var it = { pts: pts, n: n, d: new Array(n) };
      grp.items.push(it); items.push(it);
    });
    groups.push(grp);
    p.style.display = 'none';
  });
  if (!items.length) return;
  var restDone = false;

  var L = maxX - minX;                 // body length in local units
  var A0 = L * 0.048;                  // tail amplitude
  var LAM = 0.9;                       // wavelength in body lengths
  var W = 2 * Math.PI * 0.85;          // body wave, 0.85 Hz
  var finX = minX + L * 0.70;          // pectoral fin
  var finW = L * 0.09;
  var finA = L * 0.012;
  var driftX = L * 0.010, driftY = L * 0.008;
  var t0 = performance.now();
  var raf;

  function frame(now) {
    var t = (typeof window.__rigT === 'number') ? window.__rigT : (now - t0) / 1000;
    /* idle drift, decaying to nothing so the finished lockup sits exact */
    var decay = t < 1.5 ? (1 - t / 1.5) : 0;
    var dx = driftX * Math.sin(1.1 * t) * decay;
    var dy = driftY * Math.sin(0.8 * t + 0.6) * decay;
    host.setAttribute('transform',
      'translate(' + dx.toFixed(2) + ',' + dy.toFixed(2) + ') scale(0.637970) translate(-328.1880,-259.5940)');
    for (var k = 0; k < items.length; k++) {
      var it = items[k], pts = it.pts, out = it.d, n = it.n;
      for (var i = 0; i < n; i++) {
        var x = pts[i * 2], y = pts[i * 2 + 1];
        var s = (x - minX) / L;                       // 0 at the tail, 1 at the head
        var damp = Math.max(0, Math.min(1, (2.05 - t) / 0.5));
        var amp = A0 * Math.pow(1 - s, 2.1) * damp;
        var off = amp * Math.sin(2 * Math.PI * (s / LAM) + W * t);
        var fx = (x - finX) / finW;
        off += finA * Math.sin(1.7 * t + 1.1) * Math.exp(-fx * fx);
        out[i] = (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + off).toFixed(1);
      }
    }
    for (var gi = 0; gi < groups.length; gi++) {
      var gg = groups[gi], dd = '';
      for (var gj = 0; gj < gg.items.length; gj++) dd += gg.items[gj].d.join('') + 'Z';
      gg.el.setAttribute('d', dd);
    }
    if (t >= 2.05 && !restDone) {
      restDone = true;
      for (var q = 0; q < groups.length; q++) groups[q].el.style.display = 'none';
      for (var r = 0; r < originals.length; r++) originals[r].style.display = '';
      host.setAttribute('transform', 'translate(0.0000,0.0000) scale(0.637970) translate(-328.1880,-259.5940)');
      return;
    }
    if (t < 2.4) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  window.addEventListener('pagehide', function () { if (raf) cancelAnimationFrame(raf); });
})();

/* dock: measure the site logo and hand off on identical pixels */
(function () {
  var root = document.documentElement;
  if (root.classList.contains('no-splash')) return;
  var lock = document.querySelector('.hd-lock');
  if (!lock) return;
  window.__handoff = function () {
    var sp = document.querySelector('.splash');
    if (sp && sp.parentNode) sp.parentNode.removeChild(sp);
    root.classList.remove('splash-on');
  };
  if (root.classList.contains('no-target')) {
    setTimeout(function () { if (window.__rigT === undefined) window.__handoff(); }, 620);
    return;
  }
  var target = document.querySelector('.hero-logo img');
  function measure() {
    if (!target) return;
    lock.style.left = ''; lock.style.top = ''; lock.style.width = '';
    lock.style.marginLeft = ''; lock.style.marginTop = '';
    var l = lock.getBoundingClientRect(), b = target.getBoundingClientRect();
    if (!l.width || !b.width) return;
    lock.style.marginLeft = '0px';
    lock.style.marginTop = '0px';
    lock.style.left = l.left + 'px';
    lock.style.top = l.top + 'px';
    lock.style.width = l.width + 'px';
    lock.style.setProperty('--x', b.left + 'px');
    lock.style.setProperty('--y', b.top + 'px');
    lock.style.setProperty('--w', b.width + 'px');
  }

  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  setTimeout(measure, 900); setTimeout(measure, 1400); setTimeout(measure, 1620);
  setTimeout(function () { if (window.__rigT === undefined) window.__handoff(); }, 2200);
})();


/* the sea moves: the ground drifts like water while the page scrolls */
(function () {
  try {
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (rm.matches) return;
    var root = document.documentElement;
    var keys = ['x1', 'y1', 'x2', 'y2', 'x3', 'y3'];
    var cur = { x1: 0, y1: 0, x2: 0, y2: 0, x3: 0, y3: 0 };
    var raf = 0;
    function want(y) {
      return {
        x1: Math.sin(y / 820) * 26,
        y1: -y * 0.05 + Math.sin(y / 900) * 7,
        x2: Math.sin(y / 640 + 1.15) * 34,
        y2: -((y * 0.14) % 46),
        x3: Math.sin(y / 560 + 2.2) * 16,
        y3: -Math.min(y * 0.32, 260) + Math.sin(y / 700 + 0.6) * 9
      };
    }
    function frame() {
      var y = window.pageYOffset || root.scrollTop || 0;
      var t = want(y), moving = false;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], d = t[k] - cur[k];
        if (Math.abs(d) > 0.12) { moving = true; }
        cur[k] += d * 0.085;
      }
      root.style.setProperty('--x1', cur.x1.toFixed(1) + 'px');
      root.style.setProperty('--d1', cur.y1.toFixed(1) + 'px');
      root.style.setProperty('--x2', cur.x2.toFixed(1) + 'px');
      root.style.setProperty('--d2', cur.y2.toFixed(1) + 'px');
      root.style.setProperty('--x3', cur.x3.toFixed(1) + 'px');
      root.style.setProperty('--d3', cur.y3.toFixed(1) + 'px');
      raf = moving ? requestAnimationFrame(frame) : 0;
    }
    function kick() { if (!raf) { raf = requestAnimationFrame(frame); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    kick();
  } catch (e) {}
})();
