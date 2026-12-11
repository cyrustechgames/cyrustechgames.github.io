/* CyrusTech Games hub helper: injected into every game page by build.py.
   Adds a link back to the games home, records the last game played, and
   registers the offline service worker. No tracking: everything stays on the device. */
(function () {
  var slug = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  try {
    var k = 'cyrustech.hub.v1', h = JSON.parse(localStorage.getItem(k) || '{}');
    h.last = slug; h.plays = h.plays || {}; h.plays[slug] = (h.plays[slug] || 0) + 1;
    localStorage.setItem(k, JSON.stringify(h));
  } catch (e) {}
  var LINK = '<a class="ct-home" href="../" aria-label="Back to all CyrusTech games"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h5v-5.5h3V20h5V9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Home</span></a>';
  var css = document.createElement('style');
  css.textContent = '.brand:has(.ct-home){display:block;line-height:1;opacity:1!important}' +
    'a.ct-home{display:inline-flex;align-items:center;gap:6px;min-height:44px;min-width:44px;padding:0 16px 0 12px;margin:2px 0;border-radius:999px;' +
    'background:color-mix(in srgb,currentColor 14%,transparent);border:1.5px solid color-mix(in srgb,currentColor 35%,transparent);' +
    'color:inherit;height:auto!important;font:700 16px/1 Outfit,system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;text-decoration:none;white-space:nowrap;' +
    '-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:background .15s,transform .1s;box-sizing:border-box}' +
    'a.ct-home svg{width:18px!important;height:18px!important;flex:none;margin:0!important}a.ct-home span{font:700 16px/1 Outfit,system-ui,-apple-system,sans-serif!important;color:inherit!important;background:none!important;-webkit-text-fill-color:currentColor!important}' +
    'a.ct-home:hover{background:color-mix(in srgb,currentColor 24%,transparent)}a.ct-home:active{transform:scale(.95)}' +
    'a.ct-home:focus-visible{outline:3px solid currentColor;outline-offset:2px}';
  document.head.appendChild(css);
  function linkAll() {
    var bs = document.querySelectorAll('.brand');
    for (var i = 0; i < bs.length; i++) if (!bs[i].querySelector('a')) bs[i].innerHTML = LINK;
    return bs.length;
  }
  function addHome() {
    if (!linkAll()) {
      var a = document.createElement('a');
      a.href = '../'; a.textContent = '\u2039 Games'; a.setAttribute('aria-label', 'All CyrusTech games');
      a.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 6px);left:8px;z-index:9999;padding:4px 10px;border-radius:99px;background:rgba(0,0,0,.35);color:#fff;font:600 13px Outfit,system-ui,sans-serif;text-decoration:none';
      document.body.appendChild(a);
    }
    // Games may add title screens later; link their CyrusTech labels too.
    new MutationObserver(function () { linkAll(); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addHome); else addHome();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});
  }
})();
