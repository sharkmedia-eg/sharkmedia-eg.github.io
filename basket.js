/* سلة الطلب: بتجمع الخدمات من صفحة الخدمات والباكات من صفحة الرئيسية، وبتبعتهم في رسالة واتساب واحدة. */
(function () {
  var WA = 'https://wa.me/201055798817';
  // اللغة بتتحدد من الصفحة نفسها: الصفحات الإنجليزية عليها lang="en".
  var LANG = (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().indexOf('en') === 0 ? 'en' : 'ar';
  var T = {
    ar: {
      region: 'طلب الخدمات',
      title: 'طلبك (',
      clear: 'مسح الكل',
      send: 'ابعت الطلب على واتساب',
      headMany: 'أهلاً شارك ميديا، عايز أطلب الخدمات دي:',
      headOne: 'أهلاً شارك ميديا، عايز أطلب الخدمة دي:',
      tailServices: 'من صفحة الخدمات على الموقع.',
      tailSite: 'من الموقع.',
      remove: 'شيل ',
      add: 'ضيف ',
      fromOrder: ' من الطلب',
      toOrder: ' للطلب',
      added: 'تمت الإضافة'
    },
    en: {
      region: 'Service order',
      title: 'Your order (',
      clear: 'Clear all',
      send: 'Send the order on WhatsApp',
      headMany: 'Hi Shark Media, I would like to order these services:',
      headOne: 'Hi Shark Media, I would like to order this service:',
      tailServices: 'From the services page on the website.',
      tailSite: 'From the website.',
      remove: 'Remove ',
      add: 'Add ',
      fromOrder: ' from the order',
      toOrder: ' to the order',
      added: 'Added'
    }
  }[LANG];
  var btns = [].slice.call(document.querySelectorAll('.svc-add, .price-add'));
  if (!btns.length) return;

  var bar = document.getElementById('svcBasket');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'basket';
    bar.id = 'svcBasket';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', T.region);
    bar.innerHTML =
      '<div class="basket-in">' +
        '<div class="basket-head">' +
          '<b>' + T.title + '<span id="svcCount">0</span>)</b>' +
          '<button class="basket-clear" type="button" id="svcClear">' + T.clear + '</button>' +
        '</div>' +
        '<ul class="basket-list" id="svcList"></ul>' +
        '<a class="basket-send" id="svcSend" href="' + WA + '" rel="noopener">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.1-.8 1-1 1.2-.4.2-.7.1a8.9 8.9 0 0 1-2.6-1.6 9.9 9.9 0 0 1-1.8-2.3c-.2-.3 0-.5.1-.6l.6-.7c.2-.2.2-.4.3-.6s0-.4 0-.5l-1-2.3c-.2-.5-.4-.5-.6-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 13.7 13.7 0 0 0 5.3 4.7 6.2 6.2 0 0 0 3.8.6 3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.2-.3-.3-.5-.4zM12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>' +
          '<span>' + T.send + '</span>' +
        '</a>' +
      '</div>';
    document.body.appendChild(bar);
  }

  var list = bar.querySelector('#svcList');
  var countEl = bar.querySelector('#svcCount');
  var sendEl = bar.querySelector('#svcSend');
  var clearEl = bar.querySelector('#svcClear');
  var picked = [];

  function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }

  function priceText(card) {
    var pv = card.querySelector('.price-value');
    if (!pv) return '';
    var bdi = pv.querySelector('bdi');
    var cur = pv.querySelector('.price-cur');
    var suf = pv.querySelector('.price-suffix');
    var out = bdi ? (text(bdi) + ' ' + text(cur)) : text(pv);
    if (suf) out += ' ' + text(suf);
    return out.replace(/\s+/g, ' ').trim();
  }

  function itemInfo(btn) {
    var card = btn.closest('.svc-card');
    if (card) {
      return { id: card.getAttribute('data-item-id') || '', name: text(card.querySelector('h3')), price: '', fromServices: true };
    }
    card = btn.closest('.price-card');
    if (!card) return { id: '', name: '', price: '', fromServices: false };
    // المعرّف الثابت للخدمة: لو الكروت اترتبت تاني، الطلب اللي في السلة بيفضل على نفس الخدمة.
    return { id: card.getAttribute('data-item-id') || '', name: text(card.querySelector('.price-name')), price: priceText(card), fromServices: false };
  }

  function label(info) {
    return info.price ? info.name + ' — ' + info.price : info.name;
  }

  function baseLabel(btn) {
    if (btn.classList.contains('price-add')) return '';
    if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent.trim());
    return btn.getAttribute('data-label');
  }

  function find(btn) {
    for (var i = 0; i < picked.length; i++) { if (picked[i].btn === btn) return i; }
    return -1;
  }

  function message() {
    var allServices = picked.every(function (p) { return p.info.fromServices; });
    var lines = picked.map(function (p, i) { return (i + 1) + ') ' + label(p.info); });
    var head = picked.length > 1 ? T.headMany : T.headOne;
    var tail = allServices ? T.tailServices : T.tailSite;
    return head + '\n' + lines.join('\n') + '\n' + tail;
  }

  function render() {
    countEl.textContent = String(picked.length);
    while (list.firstChild) { list.removeChild(list.firstChild); }
    picked.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'basket-chip';
      var span = document.createElement('span');
      span.textContent = label(p.info);
      var x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', T.remove + label(p.info));
      x.textContent = '\u00d7';
      x.addEventListener('click', function () { toggle(p.btn, false); });
      li.appendChild(span);
      li.appendChild(x);
      list.appendChild(li);
    });
    if (picked.length) {
      sendEl.setAttribute('href', WA + '?text=' + encodeURIComponent(message()));
      bar.classList.add('is-open');
      document.body.classList.add('has-basket');
    } else {
      sendEl.setAttribute('href', WA);
      bar.classList.remove('is-open');
      document.body.classList.remove('has-basket');
    }
  }

  function toggle(btn, on) {
    var i = find(btn);
    if (typeof on !== 'boolean') { on = i < 0; }
    if (on && i < 0) { picked.push({ info: itemInfo(btn), btn: btn }); }
    if (!on && i >= 0) { picked.splice(i, 1); }
    var now = find(btn) >= 0;
    btn.setAttribute('aria-pressed', now ? 'true' : 'false');
    if (!btn.classList.contains('price-add')) {
      btn.textContent = now ? T.added : baseLabel(btn);
    } else {
      btn.setAttribute('aria-label', (now ? T.remove : T.add) + label(itemInfo(btn)) + (now ? T.fromOrder : T.toOrder));
    }
    render();
  }

  /* لمعة على زرار + زي لمعة أيقونات اللينكات */
  var NS = 'http://www.w3.org/2000/svg';
  var sweeps = [];
  function addShine(btn, n) {
    var svg = btn.querySelector('svg');
    if (!svg) return;
    var id = 'paShine' + n;
    var defs = document.createElementNS(NS, 'defs');
    var cp = document.createElementNS(NS, 'clipPath');
    cp.setAttribute('id', id);
    var rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('class', 'swr');
    rect.setAttribute('x', '-10');
    rect.setAttribute('y', '-3');
    rect.setAttribute('width', '5.6');
    rect.setAttribute('height', '30');
    cp.appendChild(rect);
    defs.appendChild(cp);
    svg.insertBefore(defs, svg.firstChild);
    [['shine-plus', 'M12 5v14M5 12h14'], ['shine-check', 'M5 12.5l4.5 4.5L19 7']].forEach(function (g) {
      var grp = document.createElementNS(NS, 'g');
      grp.setAttribute('class', 'shine ' + g[0]);
      grp.setAttribute('clip-path', 'url(#' + id + ')');
      grp.setAttribute('opacity', '.62');
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', g[1]);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', '#fff');
      path.setAttribute('stroke-width', '2.4');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      grp.appendChild(path);
      svg.appendChild(grp);
    });
    sweeps.push(rect);
  }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shineN = 0;

  btns.forEach(function (btn) {
    baseLabel(btn);
    if (btn.classList.contains('price-add')) {
      btn.setAttribute('aria-label', T.add + label(itemInfo(btn)) + T.toOrder);
      if (!reduced) { addShine(btn, ++shineN); }
    }
    btn.addEventListener('click', function () {
      if (!reduced && btn.classList.contains('svc-add')) {
        btn.classList.remove('is-nudge'); void btn.offsetWidth; btn.classList.add('is-nudge');
      }
      toggle(btn);
    });
  });

  if (sweeps.length) {
    var CYCLE = 7500, DUR = 1200, STAG = 500, FROM = -10, TO = 26;
    var t0 = performance.now(), last = 0, raf = 0, timer = 0, live = true;
    function place(ms) {
      for (var i = 0; i < sweeps.length; i++) {
        var p = (ms % CYCLE) - i * STAG;
        var x = (p < 0 || p > DUR) ? FROM : (FROM + (p / DUR) * (TO - FROM));
        sweeps[i].setAttribute('x', x.toFixed(2));
      }
    }
    function activeAt(ms) {
      var m = ms % CYCLE;
      for (var i = 0; i < sweeps.length; i++) { var p = m - i * STAG; if (p >= 0 && p <= DUR) return true; }
      return false;
    }
    function schedule(ms) {
      if (timer || raf) return;
      timer = setTimeout(function () { timer = 0; last = 0; raf = requestAnimationFrame(frame); }, ms);
    }
    function frame(now) {
      raf = 0;
      if (!live || document.hidden) { schedule(700); return; }
      var ms = now - t0;
      if (ms - last > 28) { last = ms; place(ms); }
      if (activeAt(ms)) raf = requestAnimationFrame(frame);
      else schedule(Math.min(1000, CYCLE - (ms % CYCLE) + 20));
    }
    /* the sweep only runs while the cards that carry it are near the viewport */
    var host = sweeps[0].ownerSVGElement && sweeps[0].ownerSVGElement.closest
      ? sweeps[0].ownerSVGElement.closest('section') : null;
    if (host && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { live = e.isIntersecting; if (live) schedule(0); });
      }, { rootMargin: '200px' }).observe(host);
    }
    schedule(0);
  }

  if (clearEl) {
    clearEl.addEventListener('click', function () {
      picked.slice().forEach(function (p) { toggle(p.btn, false); });
      if (btns[0]) { btns[0].focus({ preventScroll: true }); }
    });
  }

  render();
})();
