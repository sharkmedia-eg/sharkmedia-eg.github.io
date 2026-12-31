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
  var x = box.querySelector('.qr-x');
  if (x) x.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && box.classList.contains('is-on')) close();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var name = String(d.get('name') || '').trim();
    var phone = String(d.get('phone') || '').trim();
    var svc = String(d.get('service') || '');
    if (!name || !phone) return;
    var en = (document.documentElement.lang || 'ar').indexOf('en') === 0;
    var text = en
      ? 'Hi Shark Media, I am ' + name + '. Service: ' + svc + '. My WhatsApp: ' + phone + '. Please send me the details.'
      : 'مرحبا شارك ميديا، أنا ' + name + '. الخدمة: ' + svc + '. رقم الواتساب: ' + phone + '. ابعتولي التفاصيل.';
    window.open('https://wa.me/201055798817?text=' + encodeURIComponent(text), '_blank', 'noopener');
    close();
  });
})();
