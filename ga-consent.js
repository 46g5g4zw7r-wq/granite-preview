// Google Analytics 4 with consent: loads gtag only after the visitor accepts.
// Measurement ID G-695T4BXZG4 (SlabTrail). No inline code: the CSP allows only same-origin scripts.
(function () {
  var ID = 'G-695T4BXZG4';
  var KEY = 'slabtrail_analytics_consent';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  var saved = null;
  try { saved = window.localStorage.getItem(KEY); } catch (e) {}

  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });

  function loadAnalytics() {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', ID, { anonymize_ip: true });
  }

  function save(value) {
    try { window.localStorage.setItem(KEY, value); } catch (e) {}
  }

  function accept() {
    save('granted');
    gtag('consent', 'update', { analytics_storage: 'granted' });
    loadAnalytics();
    hideBanner();
  }

  function decline() {
    save('denied');
    hideBanner();
  }

  var banner = null;
  function hideBanner() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
  }

  function showBanner() {
    banner = document.createElement('div');
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#1f2328;color:#fff;' +
      'padding:14px 18px;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;' +
      'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;';

    var text = document.createElement('span');
    text.textContent = 'We use Google Analytics cookies to see how people find SlabTrail. Accept, or decline and keep browsing.';
    text.style.cssText = 'flex:1 1 320px;';

    var btns = document.createElement('span');
    btns.style.cssText = 'display:flex;gap:8px;';

    var no = document.createElement('button');
    no.type = 'button';
    no.textContent = 'Decline';
    no.style.cssText = 'padding:8px 14px;border:1px solid #fff;background:transparent;color:#fff;border-radius:6px;cursor:pointer;';
    no.addEventListener('click', decline);

    var yes = document.createElement('button');
    yes.type = 'button';
    yes.textContent = 'Accept';
    yes.style.cssText = 'padding:8px 14px;border:0;background:#fff;color:#1f2328;border-radius:6px;cursor:pointer;font-weight:600;';
    yes.addEventListener('click', accept);

    btns.appendChild(no);
    btns.appendChild(yes);
    banner.appendChild(text);
    banner.appendChild(btns);
    document.body.appendChild(banner);
  }

  if (saved === 'granted') { loadAnalytics(); return; }
  if (saved === 'denied') return;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showBanner);
  } else {
    showBanner();
  }
})();
