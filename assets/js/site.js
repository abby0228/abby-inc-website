// abby-inc.com — shared behaviour. Every page works without this file.
(function () {
  var root = document.documentElement;
  var EN = root.lang === 'en';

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
      toggle.textContent = EN ? (open ? 'Close' : 'Menu') : (open ? '閉じる' : 'メニュー');
      root.classList.toggle('menu-open', open);
    });
    window.addEventListener('resize', function () { if (innerWidth > 860 && nav.classList.contains('is-open')) toggle.click(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
    });
  }

  // Section entrances
  // grids whose items enter one after another (tiles, Instagram posts, selling methods)
  document.querySelectorAll('.mosaic, .ig-grid, .methods').forEach(function (el) { el.setAttribute('data-stagger', ''); });
  var items = document.querySelectorAll('[data-reveal], [data-stagger]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // in view, or already scrolled past (a fast flick or a jump link): show it
        if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.forEach(function (el) { io.observe(el); });
    // a fast flick can carry a section past the screen between two frames; show anything reached or passed
    var pending = Array.prototype.slice.call(items), ticking = false;
    var sweep = function () {
      ticking = false;
      pending = pending.filter(function (el) {
        if (el.classList.contains('is-in')) return false;
        var r = el.getBoundingClientRect();
        if (r.height && r.top < window.innerHeight * 0.9) { el.classList.add('is-in'); io.unobserve(el); return false; }
        return true;
      });
      if (!pending.length) window.removeEventListener('scroll', onScroll);
    };
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } };
    window.addEventListener('scroll', onScroll, { passive: true });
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
      status.textContent = EN ? 'Sending…' : '送信しています…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          status.className = 'form-status form-status--ok';
          status.textContent = EN ? 'Thank you. We have received your message and will reply shortly.' : 'お問い合わせを受け付けました。内容を確認のうえ、担当者よりご連絡いたします。';
          status.focus();
        })
        .catch(function () {
          status.className = 'form-status form-status--err';
          status.textContent = EN ? 'Your message could not be sent. Please call +81 3-6416-3142 or email info@abby-inc.com.' : '送信できませんでした。お手数ですが、お電話（03-6416-3142）またはメール（info@abby-inc.com）でご連絡ください。';
          status.focus();
        })
        .finally(function () { btn.disabled = false; });
    });
  }
})();

// Purchase results filter (all rows stay visible without script)
(function () {
  var box = document.querySelector('.filter');
  if (!box) return;
  var rows = document.querySelectorAll('.results li');
  var count = document.querySelector('.filter-count');
  box.hidden = false;
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.filter__btn');
    if (!b) return;
    var f = b.getAttribute('data-f'), n = 0;
    box.querySelectorAll('.filter__btn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    rows.forEach(function (r) { var show = f === 'all' || r.getAttribute('data-cat') === f; r.hidden = !show; if (show) n++; });
    count.textContent = f === 'all' ? '' : (document.documentElement.lang === 'en' ? 'Showing ' + n + ' items' : n + '件を表示しています');
  });
})();

// Brand ticker pause button (it also pauses on hover and keyboard focus)
(function () {
  var t = document.querySelector('.ticker'), b = t && t.querySelector('.ticker__pause');
  if (!b) return;
  b.addEventListener('click', function () {
    var p = t.classList.toggle('is-paused');
    b.setAttribute('aria-pressed', p ? 'true' : 'false');
    var en = document.documentElement.lang === 'en';
    b.textContent = p ? (en ? 'Play' : '再生') : (en ? 'Pause' : '停止');
  });
})();

// Count-up for figures: the real number is already in the HTML; this only animates it once, when it scrolls into view
(function () {
  var nums = document.querySelectorAll('[data-count]');
  if (!nums.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var run = function (el) {
    var end = +el.getAttribute('data-count'), t0 = null, dur = 1400;
    var step = function (t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4); // ease-out quart
      el.textContent = fmt(end * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(end);
    };
    requestAnimationFrame(step);
  };
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      run(en.target);
    });
  }, { threshold: 0.6 });
  nums.forEach(function (el) { el.style.minWidth = el.offsetWidth + 'px'; el.style.display = 'inline-block'; io.observe(el); });
})();

// live showcase tiles (only on pages that have them)
if (document.querySelector('[data-showcase]')) {
  var sc = document.createElement('script'); sc.src = '/assets/js/showcase.js'; sc.defer = true; document.head.appendChild(sc);
}

// Instagram posts (only where there is a grid for them)
if (document.querySelector('[data-instagram]')) {
  var ig = document.createElement('script'); ig.src = '/assets/js/instagram.js'; ig.defer = true; document.head.appendChild(ig);
}
