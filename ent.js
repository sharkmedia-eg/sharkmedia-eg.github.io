/* Site entrance over the site's own sea background.
   Timeline is a pure function of t, so the preview can be captured frame by frame.
   Everything is inline SVG + CSS: no video file, nothing to download.
   If this script or its markup is missing, the page simply renders normally. */
(function () {
  var q = /[?&]ent=([0-9.]+)/.exec(location.search);
  if (q) window.__entSeek = parseFloat(q[1]);
  var root = document.documentElement;
  var ent = document.getElementById('ent');
  if (!ent) { root.classList.add('ent-done'); return; }

  var lock = document.getElementById('entLock');
  var l1 = ent.querySelector('.ent-l1');
  var l2 = ent.querySelector('.ent-l2');
  var copy = document.getElementById('entCopy');
  var shark = document.getElementById('entShark');
  var streak = ent.querySelector('.ent-streak i');
  var streakGlow = ent.querySelector('.ent-streak b');
  var scrim = ent.querySelector('.ent-scrim');
  var ring1 = document.getElementById('entRing1');
  var ring2 = document.getElementById('entRing2');
  var bloom = document.getElementById('entBloom');
  var shine = document.getElementById('entShine');
  var heroLogo = document.querySelector('.hero-logo');
  var heroImg = heroLogo ? heroLogo.querySelector('img') : null;

  var NS = 'http://www.w3.org/2000/svg';
  var T = {
    streak: [0.00, 0.70],
    shark: [0.40, 1.32],
    ring1: [1.02, 1.70],
    ring2: [1.16, 1.86],
    l1: [1.30, 1.80],
    l2: [1.46, 1.94],
    copy: 1.88,
    shine: [1.95, 2.45],
    dock: [2.45, 2.82],
    page: [2.78, 3.12],
    swap: 2.82,
    end: 3.16
  };

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seek = typeof window.__entSeek === 'number';
  var W = 0, H = 0, lockW = 0, lockH = 0, startRect = null, endRect = null;
  var ringBox = null, streakY = 0, swimDX = 0;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }


  /* ---------- the entrance's own full-screen background ---------- */
  /* Built here, not in the page markup: one place to change it, and the page HTML stays as it was. */
  var bgEl = document.getElementById('entBg');
  if (!bgEl && ent) {
    bgEl = document.createElement('div');
    bgEl.className = 'ent-bg';
    bgEl.id = 'entBg';
    bgEl.innerHTML = '<div class="bg-base"></div>'
      + '<div class="bg-rays" id="entRays">'
      + '<i style="--a:-52deg;--w:9vw;--b:15px"></i><i style="--a:-40deg;--w:6vw;--b:12px"></i>'
      + '<i style="--a:-30deg;--w:13vw;--b:17px"></i><i style="--a:-21deg;--w:5vw;--b:11px"></i>'
      + '<i style="--a:-13deg;--w:10vw;--b:14px"></i><i style="--a:-5deg;--w:4vw;--b:10px"></i>'
      + '<i style="--a:3deg;--w:15vw;--b:18px"></i><i style="--a:11deg;--w:6vw;--b:12px"></i>'
      + '<i style="--a:19deg;--w:4vw;--b:10px"></i><i style="--a:27deg;--w:11vw;--b:15px"></i>'
      + '<i style="--a:36deg;--w:5vw;--b:11px"></i><i style="--a:45deg;--w:9vw;--b:16px"></i>'
      + '<i style="--a:54deg;--w:6vw;--b:13px"></i></div>'
      + '<div class="bg-pat" id="entPat"><svg id="entPatSvg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice"></svg></div>'
      + '<div class="bg-glow"></div><div class="bg-vig"></div>';
    ent.insertBefore(bgEl, ent.firstChild);
  }
  var raysEl = document.getElementById('entRays');
  var patEl = document.getElementById('entPat');
  var patSvg = document.getElementById('entPatSvg');
  var bv = /[?&]bg=(rays|pattern)/.exec(location.search);
  var bgv = bv ? bv[1] : 'pattern';
  if (bgEl) {
    bgEl.setAttribute('data-v', bgv);
    if (raysEl) raysEl.style.display = bgv === 'rays' ? '' : 'none';
    if (patEl) patEl.style.display = bgv === 'pattern' ? '' : 'none';
  }

  function buildPattern() {
    if (!patSvg || !shark) return;
    var src = shark.querySelector('path');
    if (!src) return;
    var bb;
    try { bb = src.getBBox(); } catch (e) { return; }
    if (!bb || !bb.width) return;
    var tw = 62;                        /* shark width inside one tile, px */
    var sc = tw / bb.width;
    var tileW = 196, tileH = 158;
    var defs = document.createElementNS(NS, 'defs');
    var p = document.createElementNS(NS, 'pattern');
    p.setAttribute('id', 'entPatTile');
    p.setAttribute('width', tileW);
    p.setAttribute('height', tileH);
    p.setAttribute('patternUnits', 'userSpaceOnUse');
    p.setAttribute('patternTransform', 'rotate(-16)');
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('transform',
      'translate(' + (tileW / 2 - tw / 2 - bb.x * sc).toFixed(2) + ',' +
                    (tileH / 2 - bb.height * sc / 2 - bb.y * sc).toFixed(2) + ') scale(' + sc.toFixed(5) + ')');
    var c = src.cloneNode(true);
    c.removeAttribute('style');
    c.setAttribute('fill', '#102a86');
    c.setAttribute('fill-rule', 'evenodd');
    g.appendChild(c);
    p.appendChild(g);
    defs.appendChild(p);
    patSvg.appendChild(defs);
    var rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', '0'); rect.setAttribute('y', '0');
    rect.setAttribute('width', '100%'); rect.setAttribute('height', '100%');
    rect.setAttribute('fill', 'url(#entPatTile)');
    patSvg.appendChild(rect);
  }
  buildPattern();

  function bgApply(t) {
    if (!bgEl) return;
    /* the face holds until the logo starts to travel, then dissolves into the site */
    var out = clamp((t - 2.55) / 0.50);
    bgEl.style.opacity = (1 - out).toFixed(3);
    if (raysEl) {
      raysEl.style.transform = 'rotate(' + (Math.sin(0.5 * t) * 1.0).toFixed(2) + 'deg) scale(' + (1 + 0.025 * Math.sin(0.85 * t)).toFixed(4) + ')';
      raysEl.style.opacity = (0.92 + 0.08 * Math.sin(1.5 * t + 0.4)).toFixed(3);
    }
    if (patEl) {
      patEl.style.transform = 'translate3d(' + (-9 * Math.sin(0.30 * t)).toFixed(2) + 'px,' + (13 * Math.sin(0.24 * t + 0.8)).toFixed(2) + 'px,0)';
      patEl.style.opacity = (0.95 + 0.05 * Math.sin(1.1 * t)).toFixed(3);
    }
  }

  /* ---------- the living shark: the approved silhouette driven by a travelling wave ---------- */
  var rig = null;
  (function () {
    if (!shark) return;
    var originals = [].slice.call(shark.querySelectorAll('path'));
    if (!originals.length) return;
    var groups = [], items = [], minX = 1e9, maxX = -1e9;
    originals.forEach(function (p) {
      var pieces = [];
      p.getAttribute('d').split(/(?=M)/).forEach(function (piece) { if (piece.trim()) pieces.push(piece); });
      var vis = document.createElementNS(NS, 'path');
      vis.setAttribute('fill-rule', 'evenodd');
      shark.appendChild(vis);
      var grp = { el: vis, items: [] };
      pieces.forEach(function (d) {
        var tmp = document.createElementNS(NS, 'path');
        tmp.setAttribute('d', d);
        tmp.setAttribute('visibility', 'hidden');
        shark.appendChild(tmp);
        var len = tmp.getTotalLength();
        var n = Math.max(48, Math.round(len / 2.4));
        var pts = new Float32Array(n * 2);
        for (var i = 0; i < n; i++) {
          var pt = tmp.getPointAtLength(len * i / n);
          pts[i * 2] = pt.x; pts[i * 2 + 1] = pt.y;
          if (pt.x < minX) minX = pt.x;
          if (pt.x > maxX) maxX = pt.x;
        }
        shark.removeChild(tmp);
        var it = { pts: pts, n: n, d: new Array(n) };
        grp.items.push(it); items.push(it);
      });
      groups.push(grp);
      p.style.display = 'none';
    });
    if (!items.length) return;
    rig = { groups: groups, items: items, originals: originals, minX: minX, maxX: maxX, live: false };
  })();

  function sharkAt(t) {
    if (!rig) return;
    var rest = t >= 2.05;
    if (rest && !rig.live) {
      for (var q = 0; q < rig.groups.length; q++) rig.groups[q].el.style.display = 'none';
      for (var r = 0; r < rig.originals.length; r++) rig.originals[r].style.display = '';
      shark.setAttribute('transform', 'translate(0,0) scale(0.637970) translate(-328.1880,-259.5940)');
      rig.live = true;
      return;
    }
    if (rest) return;
    rig.live = false;
    for (var q2 = 0; q2 < rig.groups.length; q2++) rig.groups[q2].el.style.display = '';
    for (var r2 = 0; r2 < rig.originals.length; r2++) rig.originals[r2].style.display = 'none';

    var L = rig.maxX - rig.minX;
    var A0 = L * 0.048, LAM = 0.9, Wv = 2 * Math.PI * 0.85;
    var finX = rig.minX + L * 0.70, finW = L * 0.09, finA = L * 0.012;
    var driftX = L * 0.010, driftY = L * 0.008;
    var decay = t < 1.5 ? (1 - t / 1.5) : 0;
    var dx = driftX * Math.sin(1.1 * t) * decay;
    var dy = driftY * Math.sin(0.8 * t + 0.6) * decay;
    shark.setAttribute('transform',
      'translate(' + dx.toFixed(2) + ',' + dy.toFixed(2) + ') scale(0.637970) translate(-328.1880,-259.5940)');
    for (var k = 0; k < rig.items.length; k++) {
      var it = rig.items[k], pts = it.pts, out = it.d, n = it.n;
      for (var i = 0; i < n; i++) {
        var x = pts[i * 2], y = pts[i * 2 + 1];
        var s = (x - rig.minX) / L;
        var damp = Math.max(0, Math.min(1, (2.05 - t) / 0.5));
        var amp = A0 * Math.pow(1 - s, 2.1) * damp;
        var off = amp * Math.sin(2 * Math.PI * (s / LAM) + Wv * t);
        var fx = (x - finX) / finW;
        off += finA * Math.sin(1.7 * t + 1.1) * Math.exp(-fx * fx);
        out[i] = (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + off).toFixed(1);
      }
    }
    for (var gi = 0; gi < rig.groups.length; gi++) {
      var gg = rig.groups[gi], dd = '';
      for (var gj = 0; gj < gg.items.length; gj++) dd += gg.items[gj].d.join('') + 'Z';
      gg.el.setAttribute('d', dd);
    }
  }

  /* ---------- the shark group gets a wrapper so it can lift while it fades in ---------- */
  var sharkWrap = null;
  if (shark && shark.parentNode) {
    sharkWrap = document.createElementNS(NS, 'g');
    shark.parentNode.insertBefore(sharkWrap, shark);
    sharkWrap.appendChild(shark);
  }

  /* ---------- layout ---------- */
  function layout() {
    W = window.innerWidth; H = window.innerHeight;
    if (sharkWrap) sharkWrap.setAttribute('transform', 'translate(0,0)');
    lockW = Math.max(300, Math.min(660, Math.round(W * 0.34)));
    lockH = lockW * 336.95 / 1524.9;
    var cx = W / 2, cy = Math.round(H * 0.455);
    startRect = { left: cx - lockW / 2, top: cy - lockH / 2, width: lockW };
    endRect = null;
    if (heroImg) {
      var b = heroImg.getBoundingClientRect();
      if (b.width > 10) endRect = { left: b.left, top: b.top, width: b.width };
    }
    if (!endRect) endRect = { left: W / 2 - lockW / 2, top: cy - lockH / 2, width: lockW };
    streakY = cy - 1;
    swimDX = startRect.left + lockW * 0.34;

    lock.style.width = lockW + 'px';
    lock.style.left = startRect.left + 'px';
    lock.style.top = startRect.top + 'px';

    var sb = shark ? shark.getBoundingClientRect() : null;
    if (sb && sb.width) {
      ringBox = { cx: sb.left + sb.width / 2, cy: sb.top + sb.height / 2, d: sb.width * 1.05 };
    } else {
      ringBox = { cx: cx, cy: cy, d: lockW * 0.36 };
    }
    bloom.style.width = bloom.style.height = Math.round(lockW * 0.95) + 'px';
    bloom.style.left = Math.round(ringBox.cx - lockW * 0.475) + 'px';
    bloom.style.top = Math.round(ringBox.cy - lockW * 0.475) + 'px';
    [ring1, ring2].forEach(function (el) {
      el.style.width = el.style.height = Math.round(ringBox.d) + 'px';
      el.style.left = Math.round(ringBox.cx - ringBox.d / 2) + 'px';
      el.style.top = Math.round(ringBox.cy - ringBox.d / 2) + 'px';
    });
    lock.appendChild(shine);
    shine.style.width = lockW + 'px';
    shine.style.height = lockH + 'px';
  }

  /* ---------- page content that waits for the entrance ---------- */
  var pageEls = ['.pillbar', '.hero .wrap', '.hero > p.lead', '.hero-slogan', '.wa-float', '.progress'].map(function (s) {
    return document.querySelector(s);
  }).filter(Boolean);

  function apply(t) {
    var p, a;
    bgApply(t);

    /* the light streak sweeps across the water */
    p = clamp((t - T.streak[0]) / (T.streak[1] - T.streak[0]));
    if (p <= 0 || p >= 1) { streak.style.opacity = '0'; streakGlow.style.opacity = '0'; }
    else {
      var sx = Math.round(-0.4 * W + p * 1.85 * W);
      streak.style.transform = 'translate3d(' + sx + 'px,' + streakY + 'px,0) rotate(-2.5deg)';
      streak.style.opacity = (Math.sin(Math.PI * Math.min(1, p * 1.02)) * 1.4).toFixed(3);
      streakGlow.style.transform = 'translate3d(' + Math.round(sx + 0.40 * W) + 'px,' + (streakY - 60) + 'px,0)';
      streakGlow.style.opacity = (Math.sin(Math.PI * Math.min(1, p * 1.02)) * 0.9).toFixed(3);
    }

    /* the shark swims in from the left and settles into the lockup */
    p = clamp((t - T.shark[0]) / (T.shark[1] - T.shark[0]));
    var swim = 1 - Math.pow(1 - p, 3);
    a = clamp(p / 0.42);
    if (sharkWrap) {
      var ux = 1524.9 / lockW;
      var dxPx = -swimDX * (1 - swim);
      sharkWrap.style.opacity = a.toFixed(3);
      sharkWrap.setAttribute('transform', 'translate(' + (dxPx * ux).toFixed(1) + ',' + ((1 - a) * 26).toFixed(1) + ')');
    }
    sharkAt(t);

    /* the energy rings and the bloom */
    [[ring1, T.ring1], [ring2, T.ring2]].forEach(function (pair) {
      var el = pair[0], sp = pair[1];
      var q = clamp((t - sp[0]) / (sp[1] - sp[0]));
      if (q <= 0 || q >= 1) { el.style.opacity = '0'; return; }
      var sc = 0.42 + 1.20 * ease(q);
      el.style.transform = 'scale(' + sc.toFixed(3) + ')';
      el.style.opacity = (Math.sin(Math.PI * Math.pow(q, 0.6)) * 0.95).toFixed(3);
    });
    var bp = clamp((t - 1.00) / 1.30);
    var bloomA = bp <= 0 || bp >= 1 ? 0 : Math.sin(Math.PI * Math.pow(bp, 0.8)) * 0.75;
    var hit = clamp((t - T.copy) / 0.5);
    if (hit > 0 && hit < 1) bloomA = Math.max(bloomA, Math.sin(Math.PI * hit) * 0.85);
    bloom.style.opacity = bloomA.toFixed(3);
    bloom.style.transform = 'scale(' + (0.9 + 0.18 * bp).toFixed(3) + ')';

    /* SHARK / MEDIA write on, step by step */
    function wipe(el, span) {
      var q = clamp((t - span[0]) / (span[1] - span[0]));
      var steps = [100, 81.87, 61.53, 40.8, 0];
      var idx = Math.min(4, Math.floor(q * 5));
      el.style.clipPath = 'inset(0 ' + steps[idx] + '% 0 0)';
    }
    wipe(l1, T.l1);
    wipe(l2, T.l2);

    copy.style.opacity = clamp((t - T.copy) / 0.10).toFixed(3);

    /* a light pass over the finished lockup */
    var sp = clamp((t - T.shine[0]) / (T.shine[1] - T.shine[0]));
    var band = shine.firstElementChild;
    if (sp <= 0 || sp >= 1) { band.style.opacity = '0'; }
    else {
      band.style.transform = 'translate3d(' + Math.round(-130 + sp * 360) + '%,0,0) rotate(0deg)';
      band.style.opacity = (Math.sin(Math.PI * sp) * 0.6).toFixed(3);
    }

    /* dock into the hero logo */
    var dp = ease(clamp((t - T.dock[0]) / (T.dock[1] - T.dock[0])));
    lock.style.left = lerp(startRect.left, endRect.left, dp).toFixed(2) + 'px';
    lock.style.top = lerp(startRect.top, endRect.top, dp).toFixed(2) + 'px';
    lock.style.width = lerp(startRect.width, endRect.width, dp).toFixed(2) + 'px';

    /* the page arrives */
    var pp = clamp((t - T.page[0]) / (T.page[1] - T.page[0]));
    for (var i = 0; i < pageEls.length; i++) pageEls[i].style.opacity = pp.toFixed(3);
    scrim.style.opacity = (0.26 * (1 - clamp((t - 2.35) / 0.6))).toFixed(3);

    if (t >= T.swap) {
      lock.style.visibility = 'hidden';
      if (heroLogo) heroLogo.style.visibility = 'visible';
      ent.style.background = 'transparent';
    } else {
      lock.style.visibility = 'visible';
      if (heroLogo) heroLogo.style.visibility = 'hidden';
    }
    if (t >= T.end) {
      ent.style.opacity = '0';
    } else {
      ent.style.opacity = '1';
    }
  }

  function finish() {
    root.classList.remove('ent-on');
    root.classList.add('ent-done');
    for (var i = 0; i < pageEls.length; i++) pageEls[i].style.opacity = '';
    if (heroLogo) heroLogo.style.visibility = '';
    if (ent.parentNode) ent.parentNode.removeChild(ent);
  }

  /* ---------- preview capture: freeze the timeline and let the caller seek ---------- */
  if (seek) {
    layout();
    window.__entApply = function (t) { apply(t); };
    window.__entLayout = function () { layout(); window.__entApply(window.__entSeek); };
    root.classList.add('ent-on');
    apply(window.__entSeek);
    /* a stray ?ent= in the address bar must never leave the page stuck */
    setTimeout(finish, 900000);
    return;
  }

  var seen = false;
  try {
    seen = sessionStorage.getItem('smEnt') === '1';
    sessionStorage.setItem('smEnt', '1');
  } catch (e) {}
  if (seen || reduce || !shark) { finish(); return; }

  layout();
  root.classList.add('ent-on');
  if (heroLogo) heroLogo.style.visibility = 'hidden';

  var audio = new Audio();
  audio.preload = 'auto';
  audio.src = ent.getAttribute('data-audio');
  audio.volume = 0.7;

  var t0 = null, relaid = false;
  function frame(now) {
    if (t0 === null) { t0 = now; if (ent.getAttribute('data-audio')) { var ap = audio.play(); if (ap && ap.catch) ap.catch(function () {}); } }
    var t = (now - t0) / 1000;
    /* measure the hero logo once more just before the dock: fonts and images have settled by then */
    if (!relaid && t >= T.dock[0] - 0.08) { relaid = true; layout(); }
    apply(t);
    if (t < T.end) requestAnimationFrame(frame);
    else { try { audio.pause(); } catch (e) {} setTimeout(finish, 260); }
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', function () { if (document.body.contains(ent)) { layout(); } });
})();
