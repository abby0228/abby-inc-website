/* Instagram: fills every list marked data-instagram="<feed URL>" with that account's latest posts.
 *
 * Instagram does not let a website read posts directly, so each account is connected once to a feed
 * service (Behold, behold.so) and its JSON feed URL goes in the data-instagram attribute in the HTML.
 * If a feed fails, its grid stays hidden and the account's heading and follow link still show.
 */
(function () {
  'use strict';
  var COUNT = 6;

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // first line of the caption, without hashtags and emoji, for the alt text
  function caption(p) {
    return (p.prunedCaption || p.caption || '').split('\n')[0]
      .replace(/#\S+/g, '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
      .replace(/\s{2,}/g, ' ').trim().slice(0, 120);
  }

  // accepts Behold's format ({posts:[…]} or […]) and the Instagram API's ({data:[…]})
  function posts(j) {
    var list = Array.isArray(j) ? j : (j.posts || j.data || []);
    return list.map(function (p) {
      var video = p.mediaType === 'VIDEO' || p.media_type === 'VIDEO';
      var img = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) ||
        (video ? (p.thumbnailUrl || p.thumbnail_url) : (p.mediaUrl || p.media_url));
      return { href: p.permalink, img: img, caption: caption(p), video: video };
    }).filter(function (p) { return p.href && p.img && /^https:\/\/(www\.)?instagram\.com\//.test(p.href); });
  }

  function fill(grid, list) {
    var label = document.documentElement.lang === 'en' ? 'Instagram post' : 'Instagramの投稿';
    grid.innerHTML = list.slice(0, COUNT).map(function (p) {
      return '<li><a href="' + esc(p.href) + '" rel="noopener" target="_blank">' +
        '<img src="' + esc(p.img) + '" width="640" height="640" loading="lazy" decoding="async" alt="' + esc(p.caption || label) + '">' +
        (p.video ? '<span class="ig-grid__play" aria-hidden="true"></span>' : '') +
        '</a></li>';
    }).join('');
    grid.hidden = false;
  }

  if (!window.fetch) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-instagram]'), function (grid) {
    var url = grid.getAttribute('data-instagram');
    if (!/^https:\/\//.test(url)) return;
    fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { var list = posts(j); if (list.length >= 3) fill(grid, list); })
      .catch(function () { /* keep the profile link only */ });
  });
})();
