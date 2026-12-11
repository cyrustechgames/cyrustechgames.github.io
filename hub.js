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
  var LINK = '<a href="../" aria-label="All CyrusTech games" style="color:inherit;text-decoration:none;white-space:nowrap">&#8249; CyrusTech</a>';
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
