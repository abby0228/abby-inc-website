/* Google Analytics 4, through the Google Tag Manager container below (it holds the GA4 property G-SH6KJQ8CGD).
 * ID is the container ID (GTM-XXXXXXX); it is public by design. Empty = nothing is loaded. A plain GA4 ID (G-…) also works.
 * Anything added to the container runs on every page, so add only what the privacy page (第9条) describes.
 *
 * Only the real site is measured, never a preview. Advertising features are off. Visitors whose device is set to a European
 * time zone are not measured, because measuring them would need a cookie question first.
 * No names, phone numbers, addresses or message texts are ever sent.
 */
(function () {
  'use strict';
  var ID = 'GTM-T5HSK5QN';
  if (!/^(G|GTM)-[A-Z0-9]{6,12}$/.test(ID) || !/^(www\.)?abby-inc\.com$/.test(location.hostname)) return;
  var zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* unknown */ }
  if (/^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Asia\/(Nicosia|Famagusta)|Arctic\/|Africa\/Ceuta)/.test(zone)) return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag('js', new Date());
  var gtm = ID.indexOf('GTM-') === 0;
  if (gtm) window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  else gtag('config', ID);
  var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/' + (gtm ? 'gtm.js' : 'gtag/js') + '?id=' + ID; document.head.appendChild(s);

  function send(name, more) { more.transport_type = 'beacon'; gtag('event', name, more); }

  // what visitors do: call, LINE, email, open the rest of the examples
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a, button');
    if (!a) return;
    var to = a.getAttribute('href') || '';
    var name = /^tel:/.test(to) ? 'click_phone' : /^mailto:/.test(to) ? 'click_email' : /^https:\/\/lin\.ee\//.test(to) ? 'click_line' : a.closest('[data-stock-more]') ? 'show_more_stock' : '';
    if (name) gtag('event', name, { transport_type: 'beacon' });
    // which menu item and which banner link is used, and which other sites people go on to (only the address, never a name)
    var path = a.pathname || '';
    if (a.closest('.site-header')) { if (path) send('menu_click', { link_path: path }); }
    else if (a.closest('.hero, .co-band')) { if (path) send('banner_click', { link_path: path }); }
    else if (/^https?:/.test(to) && a.hostname !== location.hostname && !name) send('outbound_click', { link_host: a.hostname });
    // the stock filter, by type
    if (a.closest('[data-stock-filter]')) send('stock_filter', { filter_type: a.getAttribute('data-f') || '' });
  }, true);
  document.addEventListener('change', function (e) { // the stock filter, by brand
    if (e.target.closest && e.target.closest('[data-stock-filter] select')) send('stock_filter', { filter_brand: e.target.value || 'all' });
  });
  document.addEventListener('toggle', function (e) { // a question in the FAQ was opened
    var d = e.target;
    if (d.open && d.closest && d.closest('.faq')) send('faq_open', { question: d.querySelector('summary').textContent.trim().slice(0, 90) });
  }, true);
  // a piece in stock was opened, or its enquiry button was used: the piece only
  document.addEventListener('abby:piece', function (e) {
    var p = e.detail;
    send(p.action === 'enquiry' ? 'stock_enquiry' : 'stock_item_open', { item_id: p.id, item_brand: p.brand, item_type: p.type });
  });
  // the enquiry form was sent: only which kind of enquiry
  document.addEventListener('abby:sent', function (e) { gtag('event', 'generate_lead', { enquiry_type: e.detail || '' }); });
})();
