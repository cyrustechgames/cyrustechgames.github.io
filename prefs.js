/* CyrusTech preferences (theme, big, mute, music, rewards, timer, reduceMotion), shared by every page on the site.
   localStorage "cyrustech.prefs.v1" = {theme:"dark"|"light", big:true|false}. No theme = follow the device. */
(function () {
  var K = 'cyrustech.prefs.v1', d = document.documentElement;
  function get() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function set(p) { try { localStorage.setItem(K, JSON.stringify(p)); } catch (e) {} }
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  function apply() {
    var p = get(), light = p.theme ? p.theme === 'light' : !!(mq && mq.matches);
    var rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;
    d.classList.toggle('light', light); d.classList.toggle('big', !!p.big);
    d.classList.toggle('reduce', p.reduceMotion == null ? rm : !!p.reduceMotion);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = light ? '#f4f6fb' : '#15254d';
    var t = document.getElementById('prefTheme'), b = document.getElementById('prefBig');
    if (t) { t.textContent = light ? '☾' : '☀'; t.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'); t.title = t.getAttribute('aria-label'); }
    if (b) { b.setAttribute('aria-pressed', p.big ? 'true' : 'false'); b.title = p.big ? 'Normal text size' : 'Larger text'; }
  }
  window.CTPrefs = { get: get, set: function (patch) { var p = get(); for (var k in patch) { if (patch[k] === null) delete p[k]; else p[k] = patch[k]; } set(p); apply(); } };
  apply();
  if (mq && mq.addEventListener) mq.addEventListener('change', apply);
  addEventListener('storage', function (e) { if (e.key === K) apply(); });
  document.addEventListener('DOMContentLoaded', function () {
    apply();
    var t = document.getElementById('prefTheme'), b = document.getElementById('prefBig');
    if (t) t.onclick = function () { var p = get(); p.theme = d.classList.contains('light') ? 'dark' : 'light'; set(p); apply(); };
    if (b) b.onclick = function () { var p = get(); p.big = !p.big; set(p); apply(); };
  });
})();
