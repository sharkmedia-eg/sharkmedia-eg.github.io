/* section reveals: staggered opacity + rise + blur, resolving once as each section enters view */
(function () {
  var root = document.documentElement;
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('rv-on');
  var secs = [].slice.call(document.querySelectorAll('section.section, section.strip'));
  secs.forEach(function (sec) {
    if (sec.hasAttribute('hidden')) return;
    var items = [];
    var head = sec.querySelector('.section-head');
    if (head) items.push(head);
    ['.service', '.pillar', '.btn', '.kicker'].forEach(function (sel) {
      [].slice.call(sec.querySelectorAll(sel)).forEach(function (el) {
        if (items.indexOf(el) === -1 && !(head && head.contains(el))) items.push(el);
      });
    });
    items.forEach(function (el, i) { el.classList.add('rv'); el.style.setProperty('--i', i); });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' });
  secs.forEach(function (s) { io.observe(s); });
})();
