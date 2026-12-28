// Runs before the page is drawn (25.12.2026): sets the page language and direction, so Russian opens left to right.
// The choice comes from ?lang= in the address, then from this device, then from the phone language. Nothing is sent anywhere.
(function () {
  var LANGS = ['he', 'ru', 'en'];
  var pick = null;
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (LANGS.indexOf(q) >= 0) { pick = q; localStorage.setItem('tov-lang', q); }
    if (!pick) { var saved = localStorage.getItem('tov-lang'); if (LANGS.indexOf(saved) >= 0) pick = saved; }
  } catch (e) { /* storage blocked: fall through */ }
  if (!pick) {
    var phone = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    // Only Russian follows the phone. Many Hebrew speakers keep the phone in English, so English is by the button only.
    pick = /^ru\b/i.test(phone) ? 'ru' : 'he';
  }
  var root = document.documentElement;
  root.lang = pick;
  root.dir = pick === 'he' ? 'rtl' : 'ltr';
})();
