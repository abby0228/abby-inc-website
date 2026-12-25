/* お知らせ・ニュース: open an article over the list instead of leaving the page.
 * Used on /news/, /en/news/ and the homepage. The article comes from its own page (/news/<page>/),
 * so the text is written once; the address changes to the article while it is open, so it can be shared,
 * and Back, Esc, the close button or a click outside closes it. Without this script the cards are plain links.
 */
(function () {
  'use strict';
  if (!window.fetch || !window.DOMParser || typeof HTMLDialogElement !== 'function') return;
  var EN = document.documentElement.lang === 'en';
  var ARTICLE = /^\/(en\/)?news\/[^\/?#]+\/$/;
  var box, body, opener, listTitle = document.title, busy = false;

  function isArticle(a) {
    if (!a || !a.href || a.target || a.hasAttribute('download')) return false;
    var u = new URL(a.href, location.href);
    return u.origin === location.origin && ARTICLE.test(u.pathname);
  }

  function build() {
    box = document.createElement('dialog');
    box.className = 'nmodal';
    box.setAttribute('aria-labelledby', 'nmodal-title');
    box.innerHTML = '<div class="nmodal__panel"><div class="nmodal__bar"><button type="button" class="nmodal__close">' +
      (EN ? 'Close' : '閉じる') + '</button></div><div class="nmodal__body"></div></div>';
    body = box.querySelector('.nmodal__body');
    box.querySelector('.nmodal__close').addEventListener('click', function () { shut(); });
    // a click on the dimmed area outside the panel closes it
    box.addEventListener('click', function (e) { if (e.target === box) shut(); });
    // Esc: close through the same path, so the address goes back too
    box.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
    box.addEventListener('click', follow);
    document.body.appendChild(box);
  }

  function load(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html'), post = doc.querySelector('.post');
      if (!post) throw new Error('no article');
      ['.crumbs', '.post__back'].forEach(function (s) { var n = post.querySelector(s); if (n) n.remove(); });
      var h1 = post.querySelector('h1'); if (h1) h1.id = 'nmodal-title';
      [].forEach.call(post.querySelectorAll('[fetchpriority]'), function (n) { n.removeAttribute('fetchpriority'); });
      body.textContent = '';
      body.appendChild(document.importNode(post, true));
      return doc.title;
    });
  }

  function open(url, push) {
    if (busy) return;
    busy = true;
    if (!box) build();
    load(url).then(function (title) {
      busy = false;
      if (push) history.pushState({ nmodal: url }, '', url);
      document.title = title;
      if (!box.open) {
        opener = document.activeElement;
        document.documentElement.classList.add('has-nmodal');
        box.showModal();
      }
      top();
      box.querySelector('.nmodal__close').focus({ preventScroll: true });
    }).catch(function () { busy = false; location.href = url; });
  }

  // every article starts at its top. Set after the dialog is shown: while it is closed it has no layout,
  // so a scroll reset then is ignored and the last article's position would come back.
  function top() { body.scrollTop = 0; box.scrollTop = 0; }

  // close: step back in history when we added the entry, so Back and the close button agree
  function shut() {
    if (history.state && history.state.nmodal) history.back(); else hide();
  }

  function hide() {
    if (!box || !box.open) return;
    [].forEach.call(box.querySelectorAll('video'), function (v) { v.pause(); });
    box.close();
    document.documentElement.classList.remove('has-nmodal');
    document.title = listTitle;
    if (opener && opener.focus) opener.focus();
  }

  // links inside the open article (previous / next, related) change the article in place
  function follow(e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a || !isArticle(a) || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); e.stopPropagation();
    var url = new URL(a.href).pathname;
    load(url).then(function (title) {
      history.replaceState({ nmodal: url }, '', url);
      document.title = title;
      top();
      box.querySelector('.nmodal__close').focus({ preventScroll: true });
    }).catch(function () { location.href = url; });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.pcard > a, .news__list a.link'); // news cards, and an event that links to its own article
    if (!a || !isArticle(a) || (box && box.contains(a)) || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(new URL(a.href).pathname, true);
  });

  window.addEventListener('popstate', function (e) {
    if (e.state && e.state.nmodal) open(e.state.nmodal, false); else hide();
  });
})();
