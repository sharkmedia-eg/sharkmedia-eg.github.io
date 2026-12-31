/* Quick request: the CTA opens three fields, then hands the answer to WhatsApp.
   Without JS the CTA is still a plain WhatsApp link, so nothing breaks. */
(function () {
  var box = document.getElementById('qr');
  var triggers = document.querySelectorAll('[data-quick-request]');
  if (!box || !triggers.length) return;

  var form = box.querySelector('form');
  var lastFocus = null;

  function open(e) {
    if (e) e.preventDefault();
    lastFocus = document.activeElement;
    box.classList.add('is-on');
    var first = box.querySelector('input');
    if (first) setTimeout(function () { first.focus(); }, 40);
  }

  function close() {
    box.classList.remove('is-on');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  for (var i = 0; i < triggers.length; i++) triggers[i].addEventListener('click', open);

  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  form.addEventListener('change', function () {
    if (err && err.classList.contains('is-on') && form.querySelector('input[name="service"]:checked')) err.classList.remove('is-on');
  });
  var x = box.querySelector('.qr-x');
  if (x) x.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && box.classList.contains('is-on')) close();
  });

  var err = document.getElementById('qrErr');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var name = String(d.get('name') || '').trim();
    var phone = String(d.get('phone') || '').trim();
    var svcs = d.getAll('service').filter(Boolean);
    var en = (document.documentElement.lang || 'ar').indexOf('en') === 0;
    if (!name || !phone) return;
    if (!svcs.length) {
      if (err) err.classList.add('is-on');
      var firstChip = box.querySelector('.qr-chip span');
      if (firstChip) firstChip.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (err) err.classList.remove('is-on');
    var list = svcs.join(en ? ', ' : '، ');
    var text = en
      ? 'Hi Shark Media, I am ' + name + '. Services: ' + list + '. My WhatsApp: ' + phone + '. Please send me the details.'
      : 'مرحبا شارك ميديا، أنا ' + name + '. الخدمات: ' + list + '. رقم الواتساب: ' + phone + '. ابعتولي التفاصيل.';
    window.open('https://wa.me/201055798817?text=' + encodeURIComponent(text), '_blank', 'noopener');
    close();
  });
})();
