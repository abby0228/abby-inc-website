// abby-inc.com — shared behaviour. Every page works without this file.
(function () {
  var root = document.documentElement;
  var EN = root.lang === 'en';

  // The header follows the page; after the first few pixels it gets a ground and a smaller mark
  var markHeader = function () { root.classList.toggle('is-scrolled', window.scrollY > 24); };
  window.addEventListener('scroll', markHeader, { passive: true });
  markHeader();

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = EN ? (open ? 'Close' : 'Menu') : (open ? '閉じる' : 'メニュー');
      root.classList.toggle('menu-open', open);
      [document.querySelector('main'), document.querySelector('.site-footer')].forEach(function (e) { if (e) e.inert = open; });
    });
    window.addEventListener('resize', function () { if (innerWidth > 900 && nav.classList.contains('is-open')) toggle.click(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
    });
  }

  // Things settle in once as they are reached (see "motion" in site.css). Only what is still below the screen
  // is made to wait, so nothing is ever hidden without this script or with reduced motion.
  window.abbyReveal = function () {};
  if (window.IntersectionObserver && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    var seen = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--wait', Math.min(n++, 4) * 0.06 + 's');
        e.target.classList.remove('is-waiting');
        seen.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    window.abbyReveal = function (list) {
      Array.prototype.forEach.call(list, function (e) {
        if (e.getBoundingClientRect().top < window.innerHeight) return;
        e.classList.add('is-waiting');
        seen.observe(e);
      });
    };
    window.abbyReveal(document.querySelectorAll('main section, .feature__ph, .company__cat, .co-band__cat, .tile'));
  }

  // Phone contact bar: appears after the first screen, steps aside for the enquiry form and the footer
  var bar = document.querySelector('.callbar'), foot = document.querySelector('.site-footer'), form = document.getElementById('contact-form');
  if (bar && foot && !document.querySelector('.split--contact')) {
    var barTick = false;
    var placeBar = function () {
      barTick = false;
      var h = window.innerHeight, f = form && form.getBoundingClientRect();
      bar.classList.toggle('is-on', window.scrollY > 480 && foot.getBoundingClientRect().top > h && !(f && f.top < h && f.bottom > 0));
    };
    var askBar = function () { if (!barTick) { barTick = true; requestAnimationFrame(placeBar); } };
    window.addEventListener('scroll', askBar, { passive: true });
    window.addEventListener('resize', askBar);
    placeBar();
  }

  // Contact form: preselect the enquiry type from ?type=, send without leaving the page
  if (form) {
    var type = new URLSearchParams(location.search).get('type');
    if (type) {
      var pick = form.querySelector('input[name="inquiry_type"][data-key="' + type + '"]');
      if (pick) pick.checked = true;
    }
    // coming from a stock photo: start the message with the item
    var item = (new URLSearchParams(location.search).get('item') || '').slice(0, 120);
    if (item && !form.elements.message.value) form.elements.message.value = (EN ? 'Item: ' : 'お問い合わせ商品：') + item + '\n\n';
    // coming from the online store section: start the message with that wish
    if (new URLSearchParams(location.search).get('about') === 'store' && !form.elements.message.value) form.elements.message.value = (EN ? 'We would like to join your online store for dealers.' : '業者様向けオンラインストアの利用を希望します。') + '\n\n';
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
          var kind = form.querySelector('input[type=radio]:checked');
          document.dispatchEvent(new CustomEvent('abby:sent', { detail: kind ? kind.getAttribute('data-key') : '' })); // visitor statistics: the kind of enquiry only
          form.reset();
          status.className = 'form-status form-status--ok';
          status.textContent = EN ? 'Thank you. We have received your message and will reply shortly.' : 'お問い合わせを受け付けました。内容を確認のうえ、担当者よりご連絡いたします。';
          status.focus();
        })
        .catch(function () {
          status.className = 'form-status form-status--err';
          status.textContent = EN ? 'Your message could not be sent. Please call +81 3-6416-4057 or email contact@abby-inc.com.' : '送信できませんでした。お手数ですが、お電話（03-6416-4057）またはメール（contact@abby-inc.com）でご連絡ください。';
          status.focus();
        })
        .finally(function () { btn.disabled = false; });
    });
  }
})();

// Purchase results filter (all rows stay visible without script)
(function () {
  var box = document.querySelector('.filter');
  if (!box || !document.querySelector('.results')) return;
  var rows = document.querySelectorAll('.results li');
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
    more.firstChild.textContent = EN ? 'Show all' : 'すべて見る';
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
    show();
    var list = rows[0].parentNode;
    if (list.animate) list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  });
})();

// past pieces: the first eight, the rest on request
(function () {
  var box = document.querySelector('.past-more');
  if (!box) return;
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'link more-btn';
  b.textContent = document.documentElement.lang === 'en' ? 'Show more' : 'もっと見る';
  b.addEventListener('click', function () {
    var y = window.scrollY;
    var shown = [].filter.call(box.children, function (t) { return t.offsetParent; }).length;
    box.classList.add('is-open');
    var rest = [].slice.call(box.children, shown);
    rest.forEach(function (t) { if (t.animate) t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); });
    b.remove();
    rest[0].tabIndex = -1; rest[0].focus({ preventScroll: true });
    window.scrollTo({ top: y, behavior: 'instant' }); // stay at the first new row
  });
  box.nextElementSibling.prepend(b);
})();

// no sound anywhere on the site: every video stays muted, even if the visitor turns the sound on in its controls
document.addEventListener('volumechange', function (e) { var v = e.target; if (v.tagName === 'VIDEO' && (!v.muted || v.volume)) { v.muted = true; v.volume = 0; } }, true);
document.addEventListener('play', function (e) { var v = e.target; if (v.tagName === 'VIDEO') { v.muted = true; v.volume = 0; } }, true);

// news and blog videos: play silently while on screen, unless the visitor asked for less motion (they keep their own controls)
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.preload = 'auto'; e.target.play().catch(function () {}); } else e.target.pause(); }); }, { threshold: .4 });
  document.querySelectorAll('video[data-loop]').forEach(function (v) { vio.observe(v); });
}

// news: mark what is on now, take down what has ended (dates are Japan time)
window.abbyMarkNews = function () {
  var en = document.documentElement.lang === 'en', now = Date.now();
  [].forEach.call(document.querySelectorAll('.news__list li'), function (li) {
    var start = li.getAttribute('data-start'), end = li.getAttribute('data-end');
    if (end && now > Date.parse(end)) { li.remove(); return; }
    if (!start || li.querySelector('.news__label b')) return;
    var b = document.createElement('b');
    b.textContent = now >= Date.parse(start) ? (en ? 'On now' : '開催中') : (en ? 'Upcoming' : '開催予定');
    li.querySelector('.news__label').appendChild(b);
  });
  [].forEach.call(document.querySelectorAll('.news'), function (box) {
    if (!box.querySelector('li') && !box.hasAttribute('data-wait')) box.remove(); // /news/ waits for news.js
  });
};
window.abbyMarkNews();
if (document.body.classList.contains('home')) { // the team's news sheet
  var ns = document.createElement('script'); ns.src = '/assets/js/news.js?v=c13'; ns.defer = true; document.head.appendChild(ns);
}

// pictures and videos: no right-click or long-press menu and no dragging, so they are not saved by the usual ways
['contextmenu', 'dragstart'].forEach(function (type) {
  document.addEventListener(type, function (e) {
    if (e.target.closest && e.target.closest('img, video, picture, .tile__ph, .ig-grid, .news__pic, .viewer')) e.preventDefault();
  });
});

// a link to a section (#stock): things that load after the jump change the height above it, so line it up again unless the visitor has moved
(function () {
  var goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (!goal || !document.fonts) return;
  var moved = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { window.addEventListener(t, function () { moved = true; }, { passive: true, once: true }); });
  var align = function () { if (!moved) goal.scrollIntoView({ behavior: 'instant', block: 'start' }); };
  // photos, stock and fonts arrive in any order during the first seconds: keep the section in place until then
  var watch = window.ResizeObserver && new ResizeObserver(align);
  if (watch) watch.observe(document.body);
  setTimeout(function () { moved = true; if (watch) watch.disconnect(); }, 6000);
  window.addEventListener('load', function () { document.fonts.ready.then(align); });
})();

// the links to the parts of a page: mark the part being read
(function () {
  var links = [].slice.call(document.querySelectorAll('.jump a'));
  if (!links.length) return;
  var parts = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }), waiting = false;
  var mark = function () {
    waiting = false;
    var line = innerHeight * .4, now = -1;
    parts.forEach(function (p, i) { if (p && p.getBoundingClientRect().top <= line) now = i; });
    links.forEach(function (a, i) { if (i === now) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  };
  window.addEventListener('scroll', function () { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }, { passive: true });
  window.addEventListener('resize', mark);
  mark();
})();

// visitor statistics (does nothing until its ID is filled in)
var ga = document.createElement('script'); ga.src = '/assets/js/analytics.js?v=c10'; ga.defer = true; document.head.appendChild(ga);

// live showcase tiles (only on pages that have them)
if (document.querySelector('[data-showcase]')) {
  var sc = document.createElement('script'); sc.src = '/assets/js/showcase.js?v=c10'; sc.defer = true; document.head.appendChild(sc);
}

// Instagram posts (only where there is a grid for them)
if (document.querySelector('[data-instagram]')) {
  var ig = document.createElement('script'); ig.src = '/assets/js/instagram.js?v=c9'; ig.defer = true; document.head.appendChild(ig);
}
