/* お知らせ・ニュース archive (/news/, /en/news/): category, year and keyword filters and "show more".
 * Every article is already in the page (made by scripts/posts.mjs), so without this script the full list shows.
 * The choice is kept in the address (?cat=auction&year=2026&q=word) so a filtered list can be shared.
 */
(function () {
  'use strict';
  var form = document.querySelector('.filters'), list = document.querySelector('.pcards--archive');
  if (!form || !list) return;
  var cards = [].slice.call(list.querySelectorAll('.pcard')), years = [].slice.call(list.querySelectorAll('.pcards__year'));
  var buttons = [].slice.call(form.querySelectorAll('[data-cat]')), year = form.elements.year, q = form.elements.q;
  var count = form.querySelector('.filters__count'), none = document.querySelector('.archive__none'), more = document.querySelector('.archive__more');
  var per = +form.getAttribute('data-per-page') || 12, shown = per, state = { cat: '', year: '', q: '' };
  var norm = function (s) { return (s || '').normalize('NFKC').toLowerCase().trim(); };

  function read() {
    var p = new URLSearchParams(location.search);
    state.cat = buttons.some(function (b) { return b.getAttribute('data-cat') === p.get('cat'); }) ? p.get('cat') : '';
    state.year = [].some.call(year.options, function (o) { return o.value === p.get('year'); }) ? p.get('year') : '';
    state.q = p.get('q') || '';
    year.value = state.year; q.value = state.q;
  }

  function write() {
    var p = new URLSearchParams();
    if (state.cat) p.set('cat', state.cat);
    if (state.year) p.set('year', state.year);
    if (state.q) p.set('q', state.q);
    var s = p.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
  }

  function show() {
    var words = norm(state.q).split(/\s+/).filter(Boolean), hits = 0;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === state.cat)); });
    cards.forEach(function (c) {
      var ok = (!state.cat || c.getAttribute('data-cat') === state.cat) && (!state.year || c.getAttribute('data-year') === state.year) &&
        words.every(function (w) { return c.getAttribute('data-q').indexOf(w) > -1; });
      c.match = ok;
      c.hidden = !ok || ++hits > shown;
    });
    // a year heading shows only above articles that are shown
    years.forEach(function (y) { y.hidden = !cards.some(function (c) { return !c.hidden && c.getAttribute('data-year') === y.getAttribute('data-year'); }); });
    count.textContent = hits + count.getAttribute('data-unit');
    none.hidden = hits > 0;
    more.hidden = hits <= shown;
  }

  function change() { shown = per; write(); show(); }

  buttons.forEach(function (b) { b.addEventListener('click', function () { state.cat = b.getAttribute('data-cat'); change(); }); });
  year.addEventListener('change', function () { state.year = year.value; change(); });
  var timer;
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { state.q = q.value.trim(); change(); }, 150); });
  form.addEventListener('submit', function (e) { e.preventDefault(); state.q = q.value.trim(); change(); q.blur(); });
  none.querySelector('button').addEventListener('click', function () { state = { cat: '', year: '', q: '' }; year.value = ''; q.value = ''; change(); buttons[0].focus(); });
  more.querySelector('button').addEventListener('click', function () {
    var first = cards.filter(function (c) { return c.match && c.hidden; })[0];
    shown += per; show();
    // move focus to the first newly shown article so keyboard users carry on from there
    var next = first && !first.hidden && first.querySelector('a');
    if (next) next.focus();
  });

  read();
  form.hidden = false;
  show();
})();
