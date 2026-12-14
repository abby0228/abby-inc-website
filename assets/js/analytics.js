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

  // what visitors do: call, LINE, email, ask about a piece, open the rest of the stock
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a, button');
    if (!a) return;
    var to = a.getAttribute('href') || '';
    var name = /^tel:/.test(to) ? 'click_phone' : /^mailto:/.test(to) ? 'click_email' : /^https:\/\/lin\.ee\//.test(to) ? 'click_line' : a.matches('.tile__ask') ? 'ask_about_item' : a.closest('[data-stock-more]') ? 'show_more_stock' : '';
    if (name) gtag('event', name, { transport_type: 'beacon' });
  }, true);
  // the enquiry form was sent: only which kind of enquiry
  document.addEventListener('abby:sent', function (e) { gtag('event', 'generate_lead', { enquiry_type: e.detail || '' }); });
})();
