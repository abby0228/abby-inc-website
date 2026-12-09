/* Instagram: shows the latest posts in every element marked data-instagram.
 *
 * Instagram does not let a website read posts directly. Connect the account to a feed service once
 * (for example Behold, behold.so: free plan, sign in with the Instagram account, create a JSON feed)
 * and put the feed URL in FEED below. Until then, or if the feed fails, the grid stays hidden and the
 * section shows only the link to the profile.
 */
(function () {
  'use strict';
  var FEED = ''; // JSON feed URL, e.g. https://feeds.behold.so/XXXXXXXX
  var COUNT = 6;

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // accepts Behold's format ({posts:[…]} or […]) and the Instagram API's ({data:[…]})
  function posts(j) {
    var list = Array.isArray(j) ? j : (j.posts || j.data || []);
    return list.map(function (p) {
      var img = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) ||
        (p.mediaType === 'VIDEO' || p.media_type === 'VIDEO' ? (p.thumbnailUrl || p.thumbnail_url) : (p.mediaUrl || p.media_url));
      return { href: p.permalink, img: img, caption: (p.prunedCaption || p.caption || '').split('\n')[0].slice(0, 120) };
    }).filter(function (p) { return p.href && p.img && /^https:\/\/(www\.)?instagram\.com\//.test(p.href); });
  }

  function fill(grid, list) {
    var label = document.documentElement.lang === 'en' ? 'Instagram post' : 'Instagramの投稿';
    grid.innerHTML = list.slice(0, COUNT).map(function (p) {
      return '<li><a href="' + esc(p.href) + '" rel="noopener" target="_blank">' +
        '<img src="' + esc(p.img) + '" width="640" height="640" loading="lazy" decoding="async" alt="' + esc(p.caption || label) + '">' +
        '</a></li>';
    }).join('');
    grid.hidden = false;
  }

  var grids = document.querySelectorAll('[data-instagram]');
  if (!FEED || !grids.length || !window.fetch) return;
  fetch(FEED).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      var list = posts(j);
      if (list.length < 3) return;
      Array.prototype.forEach.call(grids, function (g) { fill(g, list); });
    })
    .catch(function () { /* keep the profile link only */ });
})();
