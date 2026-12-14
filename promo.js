/* company promos: nothing loads until the viewer presses play, and sound only ever follows a press */
(function () {
  var cards = document.querySelectorAll('.promo');
  Array.prototype.forEach.call(cards, function (card) {
    var video = card.querySelector('video');
    var btn = card.querySelector('.promo-play');
    if (!video) return;
    function start() {
      Array.prototype.forEach.call(document.querySelectorAll('video'), function (other) {
        if (other !== video) other.pause();
      });
      video.controls = true;
      if (btn) btn.hidden = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () { if (btn) btn.hidden = false; video.controls = false; });
    }
    if (btn) btn.addEventListener('click', start);
    video.addEventListener('click', function () { if (video.paused) start(); });
    video.addEventListener('play', function () { video.controls = true; if (btn) btn.hidden = true; });
  });
})();

/* reels in the home strip: same in-place YouTube swap the work page uses */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('[data-show-reel]'), function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-yt');
      if (!id) return;
      var frame = document.createElement('div');
      frame.className = 'reel-frame';
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0';
      f.title = btn.getAttribute('aria-label') || '';
      f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      frame.appendChild(f);
      var card = btn.closest('.promo') || btn.parentNode;
      card.replaceChild(frame, btn);
    });
  });
})();
