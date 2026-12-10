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

  // Phone contact bar: appears after the first screen, steps aside for the footer (which has the same buttons)
  var bar = document.querySelector('.callbar'), foot = document.querySelector('.ft-contact');
  if (bar && foot && !document.getElementById('contact-form')) {
    var barTick = false;
    var placeBar = function () {
      barTick = false;
      bar.classList.toggle('is-on', window.scrollY > 480 && foot.getBoundingClientRect().top > window.innerHeight);
    };
    var askBar = function () { if (!barTick) { barTick = true; requestAnimationFrame(placeBar); } };
    window.addEventListener('scroll', askBar, { passive: true });
    window.addEventListener('resize', askBar);
    placeBar();
  }

  // Section entrances
  // grids whose items enter one after another (tiles, Instagram posts, selling methods)
  document.querySelectorAll('.mosaic, .ig-grid, .methods, .steps').forEach(function (el) { el.setAttribute('data-stagger', ''); });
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
    // coming from a stock photo: start the message with the item
    var item = (new URLSearchParams(location.search).get('item') || '').slice(0, 120);
    if (item && !form.elements.message.value) form.elements.message.value = (EN ? 'Item: ' : 'お問い合わせ商品：') + item + '\n\n';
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
  var EN = document.documentElement.lang === 'en', LIMIT = 12, current = 'all', open = false;
  box.hidden = false;
  var more = document.createElement('p');
  more.className = 'results-more';
  more.innerHTML = '<button type="button" class="btn"></button>';
  rows[0].parentNode.after(more);
  var show = function () {
    var n = 0;
    rows.forEach(function (r) { var hit = current === 'all' || r.getAttribute('data-cat') === current; if (hit) n++; r.hidden = !hit || (!open && n > LIMIT); });
    more.hidden = open || n <= LIMIT;
    more.firstChild.textContent = EN ? 'Show all ' + n : 'すべて見る（' + n + '件）';
    return n;
  };
  more.firstChild.addEventListener('click', function () {
    var first = [].filter.call(rows, function (r) { return r.hidden && (current === 'all' || r.getAttribute('data-cat') === current); })[0];
    open = true; show();
    if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
  });
  show();
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.filter__btn');
    if (!b) return;
    current = b.getAttribute('data-f'); open = false;
    box.querySelectorAll('.filter__btn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var n = show();
    count.textContent = current === 'all' ? '' : (EN ? n + (n === 1 ? ' item' : ' items') : n + '件');
  });
})();

// live showcase tiles (only on pages that have them)
if (document.querySelector('[data-showcase]')) {
  var sc = document.createElement('script'); sc.src = '/assets/js/showcase.js?v=st7'; sc.defer = true; document.head.appendChild(sc);
}

// Instagram posts (only where there is a grid for them)
if (document.querySelector('[data-instagram]')) {
  var ig = document.createElement('script'); ig.src = '/assets/js/instagram.js'; ig.defer = true; document.head.appendChild(ig);
}

// Header: add depth once the page has scrolled beneath it
(function () {
  var header = document.querySelector('.site-header');
  if (!header) return;
  var ticking = false;
  function update() { header.classList.toggle('is-stuck', window.scrollY > 40); ticking = false; }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();
