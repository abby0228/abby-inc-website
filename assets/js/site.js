// abby-inc.com — shared behaviour. Every page works without this file.
(function () {
  var root = document.documentElement;

  // Hero entrance
  var ready = function () { root.classList.add('is-ready'); };
  requestAnimationFrame(function () { requestAnimationFrame(ready); });
  setTimeout(ready, 400); // background tabs may not run animation frames

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? '閉じる' : 'メニュー';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
    });
  }

  // Section entrances
  var items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Contact form: preselect the enquiry type from ?type=, send without leaving the page
  var form = document.getElementById('contact-form');
  if (form) {
    var type = new URLSearchParams(location.search).get('type');
    if (type) {
      var pick = form.querySelector('input[name="inquiry_type"][data-key="' + type + '"]');
      if (pick) pick.checked = true;
    }
    var status = document.getElementById('form-status');
    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.FormData) return; // normal POST fallback
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = '送信しています…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          status.className = 'form-status form-status--ok';
          status.textContent = 'お問い合わせを受け付けました。内容を確認のうえ、担当者よりご連絡いたします。';
          status.focus();
        })
        .catch(function () {
          status.className = 'form-status form-status--err';
          status.textContent = '送信できませんでした。お手数ですが、お電話（03-6416-3142）またはメール（info@abby-inc.com）でご連絡ください。';
          status.focus();
        })
        .finally(function () { btn.disabled = false; });
    });
  }
})();
