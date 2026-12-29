/* Site entrance: the logo animation plays, the curtain lifts, the page is there.
   Never blocks the page: skip control, a watchdog if the clip is slow, one play per visit. */
(function () {
  var el = document.getElementById('intro');
  var root = document.documentElement;
  if (!el) { root.classList.add('intro-done'); return; }

  var seen = false;
  try {
    seen = sessionStorage.getItem('smIntro') === '1';
    sessionStorage.setItem('smIntro', '1');
  } catch (e) {}

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clip = el.querySelector('video');
  var skip = el.querySelector('.intro-skip');
  var done = false, watch = 0, cap = 0;
  var audio = null;

  /* الصوت: بيتشغل مع الكليب. لو المتصفح رفض التشغيل بغير ضغطة، نسكت ونكمل عادي. */
  function stopAudio() {
    if (!audio) return;
    try { audio.pause(); } catch (e) {}
  }

  function remove() {
    root.classList.add('intro-done');
    root.classList.remove('intro-on');
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  function finish(instant) {
    if (done) return;
    done = true;
    clearTimeout(watch); clearTimeout(cap);
    if (clip) { try { clip.pause(); } catch (e) {} }
    stopAudio();
    if (instant) { remove(); return; }
    el.classList.add('is-out');
    root.classList.add('intro-done');
    setTimeout(remove, 640);
  }

  if (seen || reduce || !clip) { finish(true); return; }

  var src = clip.getAttribute(window.matchMedia('(max-width: 720px)').matches ? 'data-src-small' : 'data-src') ||
            clip.getAttribute('data-src');
  if (!src) { finish(true); return; }

  root.classList.add('intro-on');
  var poster = clip.getAttribute('data-poster');
  if (poster) clip.poster = poster;

  clip.addEventListener('ended', function () { finish(); });
  clip.addEventListener('error', function () { finish(true); });
  if (skip) skip.addEventListener('click', function () { finish(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(); });

  /* a clip that never gets going must not hold the page */
  watch = setTimeout(function () { if (clip.readyState < 2) finish(true); }, 2600);
  clip.addEventListener('loadedmetadata', function () {
    clearTimeout(watch);
    clearTimeout(cap);
    var ms = isFinite(clip.duration) && clip.duration > 0 ? clip.duration * 1000 + 1500 : 6000;
    cap = setTimeout(function () { finish(); }, ms);
  });

  var audioSrc = clip.getAttribute('data-audio');
  if (audioSrc) {
    audio = new Audio();
    audio.preload = 'auto';
    audio.src = audioSrc;
    audio.volume = 0.55;
    var audioStarted = false;
    clip.addEventListener('playing', function () {
      if (audioStarted || done) return;
      audioStarted = true;
      var ap = audio.play();
      if (ap && ap.catch) ap.catch(function () { stopAudio(); });
    });
  }

  clip.src = src;
  var p = clip.play();
  if (p && p.catch) p.catch(function () { finish(true); });
  cap = setTimeout(function () { finish(); }, 8000);
})();
