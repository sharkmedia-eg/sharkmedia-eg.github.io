(function () {
  document.querySelectorAll('.price-more').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.hidden = open;
      btn.classList.remove('is-nudge');
      void btn.offsetWidth;
      btn.classList.add('is-nudge');
    });
  });
})();
