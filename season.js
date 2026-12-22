/* CyrusTech seasons: festive look, challenge packs and prizes, shared by the home page and every game.
   Injected into each game by build.py. Nothing leaves the device.
   - prefs "cyrustech.prefs.v1".season === false switches the festive look off (challenges stay available).
   - "cyrustech.season.v1" = {done:{game:{xmas26:[1,0,1]}}, own:{game:{xmas:1}}}
   A game opts in at the end of its script:
     CTSeason.game({id, home:'#home', after:'.tag', packs:{xmas:{puzzles:[{n,d,go(key)}], prize:{n,k,pv,use}}}})
   and calls CTSeason.win(key) when that challenge is finished. CTSeason.owns(id,'xmas') unlocks the prize. */
(function () {
  if (window.CTSeason) return;
  var PK = 'cyrustech.prefs.v1', SK = 'cyrustech.season.v1', D = document;
  function rd(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var ymd = function (d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  /* When each season runs, as [first day, last day], both included. Add a line per season. */
  var SEASONS = {
    xmas: { name: 'Christmas', title: 'Christmas challenges', ends: '26 December', back: 'next Christmas',
      runs: function (y) { return [y * 10000 + (y === 2026 ? 1222 : 1211), y * 10000 + 1226]; } }
  };
  function current() {
    var d = new Date(), t = ymd(d), y = d.getFullYear(), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    var force = local && (location.search.match(/[?&]season=(\w+)/) || [])[1];
    if (force === 'none') return null;
    for (var id in SEASONS) { var r = SEASONS[id].runs(y); if (force ? force === id : t >= r[0] && t <= r[1]) return { id: id, yr: id + String(y).slice(2), s: SEASONS[id] }; }
    return null;
  }
  var NOW = current();
  function lookOn() { return !!NOW && rd(PK).season !== false; }
  function setLook(on) { var p = rd(PK); if (on) delete p.season; else p.season = false; wr(PK, p); paint(); }
  function light() { var p = rd(PK); return p.theme ? p.theme === 'light' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches); }
  function calm() { var p = rd(PK); return p.reduceMotion != null ? !!p.reduceMotion : !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function big() { return !!rd(PK).big; }
  function doneOf(gid, yr) { var d = rd(SK).done; return ((d && d[gid]) || {})[yr || (NOW && NOW.yr)] || []; }
  function count(gid) { return doneOf(gid).filter(Boolean).length; }
  function owns(gid, sid) { var o = rd(SK).own; return !!(o && o[gid] && o[gid][sid]); }

  /* ---------- scenery ---------- */
  var enc = function (s) { return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")'; };
  function flakes(size, n, rmin, rmax, col, seed) {
    var s = seed, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, o = '';
    for (var i = 0; i < n; i++) o += '<circle cx="' + (r() * (size - 16) + 8).toFixed(1) + '" cy="' + (r() * (size - 16) + 8).toFixed(1) + '" r="' + (rmin + r() * (rmax - rmin)).toFixed(2) + '" fill="' + col + '" opacity="' + (.35 + r() * .6).toFixed(2) + '"/>';
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '">' + o + '</svg>');
  }
  var BULB = ['#ff5a4d', '#ffc83d', '#3ddc84', '#4da3ff', '#ff7ad1'];
  function garland() { // one 300px tile: a sagging green wire with glowing bulbs
    var o = '<defs>' + BULB.map(function (c, i) { return '<radialGradient id="g' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".75"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient><linearGradient id="b' + i + '" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".85"/></linearGradient>'; }).join('') + '</defs>' +
      '<path d="M0 2Q75 26 150 2T300 2" transform="scale(1 1)" fill="none" stroke="#0d3b26" stroke-width="3"/><path d="M0 2Q75 26 150 2M150 2Q225 26 300 2" fill="none" stroke="#1f7a4d" stroke-width="2"/>';
    for (var i = 0; i < 10; i++) { var x = 15 + i * 30, u = (x % 150) / 150, y = 2 + 48 * u * (1 - u), k = i % 5, a = (i % 2 ? 1 : -1) * 9;
      o += '<g transform="translate(' + x + ' ' + y.toFixed(1) + ') rotate(' + a + ')"><circle cy="10" r="13" fill="url(#g' + k + ')"/><rect x="-2.4" y="-1" width="4.8" height="5" rx="1.2" fill="#c9962e"/><path d="M0 3.5C4.6 6 4.6 11 0 16.5C-4.6 11-4.6 6 0 3.5Z" fill="url(#b' + k + ')"/></g>'; }
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="38">' + o + '</svg>');
  }
  function pine(x, y, h, c, snow) { var w = h * .5, o = '<rect x="' + (x - h * .03) + '" y="' + (y - h * .1) + '" width="' + h * .06 + '" height="' + h * .12 + '" fill="#4a2f1b"/>';
    for (var i = 0; i < 4; i++) { var t = y - h * .08 - i * h * .21, ww = w * (1 - i * .2) / 2, hh = h * .33; o += '<path d="M' + x + ' ' + (t - hh) + 'L' + (x + ww) + ' ' + t + 'Q' + x + ' ' + (t + h * .035) + ' ' + (x - ww) + ' ' + t + 'Z" fill="' + c + '"/><path d="M' + x + ' ' + (t - hh) + 'L' + (x + ww * .55) + ' ' + (t - hh * .45) + 'Q' + (x + ww * .2) + ' ' + (t - hh * .6) + ' ' + x + ' ' + (t - hh * .42) + 'Q' + (x - ww * .25) + ' ' + (t - hh * .62) + ' ' + (x - ww * .55) + ' ' + (t - hh * .45) + 'Z" fill="' + snow + '" opacity=".85"/>'; }
    return o; }
  function hills(lt) {
    var far = lt ? '#cfdcf3' : '#1d3563', near = lt ? '#ffffff' : '#c9d8f5', mid = lt ? '#e6eefb' : '#3f5f9c', t1 = lt ? '#7fa894' : '#123c38', t2 = lt ? '#4f8a6d' : '#17573f', sn = lt ? '#ffffff' : '#dbe7ff', o = '';
    o += '<path d="M0 90Q200 40 420 84T860 70T1200 88V200H0Z" fill="' + far + '"/>';
    [40, 110, 190, 330, 520, 610, 760, 900, 985, 1130].forEach(function (x, i) { o += pine(x, 112 + (i % 3) * 5, 52 + (i * 17) % 34, t1, sn); });
    o += '<path d="M0 118Q160 92 380 122T800 112T1200 124V200H0Z" fill="' + mid + '"/>';
    [75, 255, 455, 690, 840, 1060].forEach(function (x, i) { o += pine(x, 150 + (i % 2) * 6, 74 + (i * 23) % 36, t2, sn); });
    o += '<path d="M0 152Q220 126 480 154T960 146T1200 150V200H0Z" fill="' + near + '"/>';
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="200" viewBox="0 0 1200 200">' + o + '</svg>');
  }
  var art = {};
  function css() {
    var lt = light(), k = lt ? 'l' : 'd';
    if (!art[k]) { var c = lt ? '#7d9bd1' : '#ffffff'; art[k] = [flakes(260, 9, 1.6, 3.2, c, 11), flakes(180, 11, .8, 1.7, c, 29), hills(lt)]; }
    art.g = art.g || garland();
    var a = art[k];
    return '.cts-sc{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;place-self:stretch!important;overflow:hidden;pointer-events:none;z-index:-1;contain:strict}' +
      '.cts-sc.home{background:' + (lt ? 'radial-gradient(70% 45% at 0 0,rgba(214,48,49,.16),transparent 70%),radial-gradient(80% 50% at 100% 100%,rgba(30,140,90,.2),transparent 70%)' : 'radial-gradient(75% 50% at 0 0,rgba(196,30,48,.34),transparent 70%),radial-gradient(85% 55% at 100% 70%,rgba(20,130,82,.34),transparent 72%)') + '}' +
      '.cts-sc.play{background:' + (lt ? 'radial-gradient(70% 40% at 0 0,rgba(214,48,49,.1),transparent 70%),radial-gradient(70% 40% at 100% 100%,rgba(30,140,90,.12),transparent 70%)' : 'radial-gradient(75% 45% at 0 0,rgba(196,30,48,.24),transparent 70%),radial-gradient(85% 50% at 100% 100%,rgba(20,130,82,.26),transparent 72%)') + '}' +
      '.cts-sc i{position:absolute;left:0;right:0;display:block}' +
      '.cts-sc .cts-a{top:-260px;bottom:0;background:' + a[0] + ';animation:ctsF1 19s linear infinite;will-change:transform;opacity:.8}' +
      '.cts-sc .cts-b{top:-180px;bottom:0;background:' + a[1] + ';animation:ctsF2 23s linear infinite;will-change:transform;opacity:.6}' +
      '.cts-sc.play .cts-a{opacity:.55}.cts-sc.play .cts-b{opacity:.45}' +
      '.cts-sc .cts-g{top:env(safe-area-inset-top);height:38px;background:' + art.g + ' 50% 0/300px 38px repeat-x}' +
      '.cts-sc .cts-h{bottom:0;height:min(200px,24vh);background:' + a[2] + ' 50% 100%/auto 100% repeat-x;opacity:' + (lt ? .9 : .5) + '}' +
      '.cts-on a.ct-home,.cts-on button.ct-back{-webkit-backdrop-filter:blur(7px) saturate(.7);backdrop-filter:blur(7px) saturate(.7)}' +
      '.cts-calm .cts-sc .cts-a,.cts-calm .cts-sc .cts-b{animation:none}' +
      '@keyframes ctsF1{to{transform:translateY(260px)}}@keyframes ctsF2{to{transform:translateY(180px)}}';
  }
  var styleEl = null, bodySc = null;
  function layer(kind) { var e = D.createElement('div'); e.className = 'cts-sc ' + kind; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i class="cts-b"></i><i class="cts-a"></i>' + (kind === 'home' ? '<i class="cts-h"></i>' : '') + '<i class="cts-g"></i>'; return e; }
  function dress(home) {
    var on = lookOn();
    D.documentElement.classList.toggle('cts-on', on); D.documentElement.classList.toggle('cts-calm', calm());
    if (on) { if (!styleEl) { styleEl = D.createElement('style'); D.head.appendChild(styleEl); } var c = css(); if (styleEl.__c !== c) { styleEl.textContent = c; styleEl.__c = c; } }
    if (on && D.body) { D.body.style.isolation = 'isolate'; if (!bodySc || !bodySc.isConnected) D.body.insertBefore(bodySc = layer(home === true ? 'home' : 'play'), D.body.firstChild); }
    else if (bodySc) { bodySc.remove(); bodySc = null; }
    if (home && home.nodeType) { var s = home.querySelector(':scope > .cts-sc'); if (on && !s) home.insertBefore(layer('home'), home.firstChild); if (!on && s) s.remove(); }
  }

  /* ---------- shared pieces (inside shadow roots, so game styles never leak in) ---------- */
  var TREE = '<svg viewBox="0 0 90 100" aria-hidden="true"><defs><linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="#37b57a"/><stop offset=".55" stop-color="#1b8a55"/><stop offset="1" stop-color="#0d5a37"/></linearGradient><radialGradient id="r" cx=".35" cy=".3"><stop offset="0" stop-color="#ffb3a8"/><stop offset=".45" stop-color="#e5383b"/><stop offset="1" stop-color="#8d0f1a"/></radialGradient><radialGradient id="y" cx=".35" cy=".3"><stop offset="0" stop-color="#fff6cf"/><stop offset=".5" stop-color="#f5b942"/><stop offset="1" stop-color="#a8660c"/></radialGradient><radialGradient id="h"><stop offset="0" stop-color="#ffe9a3" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse cx="45" cy="93" rx="34" ry="5" fill="rgba(0,0,0,.28)"/><rect x="39" y="80" width="12" height="13" rx="2" fill="#6b3f1c"/><path d="M45 48 80 80Q45 90 10 80Z" fill="url(#t)"/><path d="M45 32 72 60Q45 69 18 60Z" fill="url(#t)" stroke="rgba(0,0,0,.18)"/><path d="M45 14 63 40Q45 47 27 40Z" fill="url(#t)" stroke="rgba(0,0,0,.18)"/>' +
    '<path d="M24 41Q42 52 66 44M15 61Q42 74 76 64M10 80Q40 90 78 78" fill="none" stroke="#ffe08a" stroke-width="1.8" opacity=".9"/>' +
    '<g fill="url(#r)"><circle cx="36" cy="38" r="4"/><circle cx="58" cy="56" r="4.6"/><circle cx="26" cy="75" r="5"/><circle cx="66" cy="78" r="4.6"/></g><g fill="url(#y)"><circle cx="52" cy="33" r="3.4"/><circle cx="32" cy="57" r="4.2"/><circle cx="47" cy="73" r="5"/></g>' +
    '<circle cx="45" cy="12" r="15" fill="url(#h)"/><path d="m45 2 3 6.5 7 .8-5.2 4.8 1.4 7L45 17.6l-6.2 3.5 1.4-7L35 9.3l7-.8z" fill="#ffd95e" stroke="#c98a12" stroke-width=".8"/></svg>';
  var CAP = '<svg class="cap" viewBox="0 0 600 26" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 0H600V9Q588 20 574 11Q556 26 536 12Q520 18 506 10Q486 25 462 11Q444 17 430 10Q404 28 380 11Q362 17 348 10Q326 23 304 11Q286 18 270 10Q246 27 222 11Q204 16 190 10Q168 24 146 11Q128 18 112 10Q90 26 66 11Q50 17 36 10Q18 22 0 11Z" fill="#fff"/><path d="M0 9Q18 20 36 8M66 9Q90 24 112 8M146 9Q168 22 190 8M222 9Q246 25 270 8M304 9Q326 21 348 8M380 9Q404 26 430 8M462 9Q486 23 506 8M536 10Q556 24 574 9" fill="none" stroke="#b9cdf0" stroke-width="2"/></svg>';
  var GIFT = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b5e"/><stop offset="1" stop-color="#a3121f"/></linearGradient><linearGradient id="b" x1="0" x2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#d9962a"/></linearGradient></defs><rect x="9" y="28" width="46" height="30" rx="4" fill="url(#a)"/><rect x="6" y="20" width="52" height="12" rx="3" fill="url(#a)" stroke="rgba(0,0,0,.2)"/><path d="M28 20h8v38h-8z" fill="url(#b)"/><path d="M32 20C22 2 8 12 20 20ZM32 20C42 2 56 12 44 20Z" fill="none" stroke="url(#b)" stroke-width="5" stroke-linejoin="round"/></svg>';
  var CSS = ':host{all:initial;display:block;font-family:Outfit,system-ui,-apple-system,sans-serif}*{box-sizing:border-box}button{font:inherit;color:inherit;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}button:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}' +
    '.card{position:relative;display:flex;align-items:center;gap:12px;width:100%;margin:0;padding:22px 14px 12px 12px;border-radius:20px;overflow:hidden;text-align:left;color:#fff;font-size:calc(15px*var(--z,1));background:radial-gradient(60% 120% at 100% 0,rgba(255,215,120,.28),transparent 60%),linear-gradient(120deg,#8f1420,#b3222c 42%,#0f5a3a);box-shadow:0 10px 24px rgba(0,0,0,.35),inset 0 0 0 1.5px rgba(255,224,138,.65),inset 0 -14px 24px rgba(0,0,0,.22);transition:transform .12s}.card:active{transform:scale(.985)}' +
    '.cap{position:absolute;left:0;right:0;top:0;width:100%;height:20px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}.card>.tr{flex:none;width:58px;height:64px;filter:drop-shadow(0 4px 5px rgba(0,0,0,.35))}.tr svg{width:100%;height:100%;display:block}.tx{flex:1;min-width:0;line-height:1.25}.tx b{display:block;font-size:1.2em;font-weight:800;letter-spacing:-.01em;text-shadow:0 1px 2px rgba(0,0,0,.35)}.tx span{display:block;opacity:.95;margin-top:2px}' +
    '.dots,.tx .dots{display:flex;gap:6px;margin-top:7px}.dots i{width:18px;height:18px;border-radius:50%;background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.55)}.dots i.on{background:radial-gradient(circle at 35% 30%,#fff6cf,#f5b942 55%,#a8660c);box-shadow:0 0 8px rgba(255,214,102,.8)}.go{flex:none;padding:10px 16px;border-radius:99px;font-weight:800;color:#3a1603;background:linear-gradient(180deg,#fff1b8,#f5b942);box-shadow:0 3px 0 #a8660c}';
  var DCSS = 'dialog{position:fixed;inset:0;margin:auto;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto;padding:0;border:0;border-radius:24px;color:var(--ink);background:var(--bg);font-size:calc(16px*var(--z,1));line-height:1.4;box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 0 0 1.5px rgba(245,185,66,.55)}dialog::backdrop{background:rgba(3,8,20,.72)}dialog[open]{animation:pop .28s cubic-bezier(.2,1.3,.4,1)}@keyframes pop{from{transform:scale(.92);opacity:0}}' +
    '.top{position:relative;padding:32px 20px 14px;color:#fff;text-align:center;background:radial-gradient(70% 120% at 50% 0,rgba(255,215,120,.3),transparent 65%),linear-gradient(120deg,#8f1420,#b3222c 45%,#0f5a3a)}.top .tr{width:84px;height:92px;margin:0 auto;filter:drop-shadow(0 6px 8px rgba(0,0,0,.4))}h2{margin:6px 0 2px;font-size:1.5em;line-height:1.15;font-weight:800}.top p{margin:0;opacity:.95}.in{padding:14px 16px 18px}' +
    '.pz{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 9px;padding:11px 12px;border-radius:16px;text-align:left;color:var(--ink);background:var(--row);box-shadow:inset 0 0 0 1px var(--line)}.pz b{display:block;font-weight:800}.pz span{display:block;color:var(--mut);font-size:.9em}.pz .n{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;font-weight:800;color:#fff;background:radial-gradient(circle at 35% 28%,#ff9c90,#d62839 50%,#7d0d18)}.pz.ok .n{background:radial-gradient(circle at 35% 28%,#a9f0c6,#1fa063 50%,#0a5232)}.pz .m{flex:1;min-width:0}.pz em{flex:none;font-style:normal;font-weight:800;color:var(--acc)}' +
    '.prize{display:flex;align-items:center;gap:14px;margin:14px 0 4px;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(245,185,66,.22),rgba(245,185,66,.06));box-shadow:inset 0 0 0 1.5px rgba(245,185,66,.6)}.pv{flex:none;width:84px;height:84px;display:grid;place-items:center;border-radius:14px;overflow:hidden}.pv>*{max-width:100%;max-height:100%}.prize b{display:block;font-weight:800}.prize span{display:block;color:var(--mut);font-size:.92em}' +
    '.big{margin:4px auto 10px;width:150px;height:150px}.c{text-align:center}.act{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:14px}.act button,.use{min-height:46px;padding:10px 20px;border-radius:99px;font-weight:800;color:var(--ink);background:var(--row);box-shadow:inset 0 0 0 1.5px var(--line)}.act .p,.use{color:#3a1603;background:linear-gradient(180deg,#fff1b8,#f5b942);box-shadow:0 3px 0 #a8660c}.use{margin-top:7px;min-height:40px;padding:7px 16px}' +
    '.sw{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin-top:10px;padding:10px 4px;background:none;color:var(--ink);text-align:left;font-weight:600}.sw i{flex:none;position:relative;width:50px;height:29px;border-radius:99px;background:rgba(128,140,170,.5)}.sw i::after{content:"";position:absolute;top:3px;left:3px;width:23px;height:23px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true] i{background:#1fa063}.sw[aria-checked=true] i::after{transform:translateX(21px)}.x{position:absolute;top:22px;right:12px;width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.28);font-size:20px;font-weight:700}';
  function vars(e) { var lt = light(); e.style.cssText = 'display:block;--z:' + (big() ? 1.2 : 1) + ';' + (lt ? '--bg:#fbfcff;--ink:#17213f;--mut:#4a5578;--row:#eef2fb;--line:rgba(18,26,51,.16);--acc:#8a5a00' : '--bg:#111d3d;--ink:#f6f2ea;--mut:#b8c3dc;--row:rgba(255,255,255,.07);--line:rgba(255,255,255,.14);--acc:#ffd36b'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function host(html, cssText) { var h = D.createElement('div'); vars(h); h.className = 'cts-host'; h.attachShadow({ mode: 'open' }).innerHTML = '<style>' + CSS + (cssText || '') + '</style>' + html; return h; }
  function putPreview(el, p) { if (!el) return; var v = p.pv; try { if (typeof v === 'function') { var r = v(el); if (typeof r === 'string') el.innerHTML = r; } else el.innerHTML = v || GIFT; } catch (e) { el.innerHTML = GIFT; } if (!el.firstChild) el.innerHTML = GIFT; }
  var openH = null;
  function dlg(html, wire) {
    closeD(); var h = openH = host('<dialog aria-label="' + (NOW ? esc(NOW.s.title) : 'Season') + '">' + html + '</dialog>', DCSS); D.body.appendChild(h);
    var d = h.shadowRoot.querySelector('dialog'); d.addEventListener('close', function () { h.remove(); if (openH === h) openH = null; });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    // keep key presses here, so a game underneath does not react to them
    h.addEventListener('keydown', function (e) { e.stopPropagation(); });
    d.showModal(); wire(h.shadowRoot, function () { d.close(); }); return h;
  }
  function closeD() { if (openH) { var h = openH; openH = null; var d = h.shadowRoot.querySelector('dialog'); if (d.open) d.close(); h.remove(); } }

  /* ---------- challenges ---------- */
  var G = null, card = null;
  function pack() { return G && NOW && G.packs[NOW.id]; }
  function start(i) { var p = pack(); if (!p) return; closeD(); var key = NOW.yr + ':' + i; try { p.puzzles[i].go(key, i); } catch (e) { console.error(e); } }
  function nextOpen() { var p = pack(), d = doneOf(G.id); for (var i = 0; i < p.puzzles.length; i++) if (!d[i]) return i; return -1; }
  function openEvent() {
    var p = pack(); if (!p) return; var d = doneOf(G.id), n = count(G.id), t = p.puzzles.length, own = owns(G.id, NOW.id);
    var h = '<div class="top">' + CAP + '<div class="tr">' + TREE + '</div><h2>' + esc(NOW.s.title) + '</h2><p>' + n + ' of ' + t + ' done · until ' + NOW.s.ends + '</p><button class="x" aria-label="Close">✕</button></div><div class="in">' +
      p.puzzles.map(function (z, i) { return '<button class="pz ' + (d[i] ? 'ok' : '') + '" data-i="' + i + '"><span class="n" style="color:#fff;font-size:1em;display:grid">' + (d[i] ? '✓' : i + 1) + '</span><span class="m" style="color:inherit;font-size:1em"><b>' + esc(z.n) + '</b><span>' + esc(z.d) + '</span></span><em>' + (d[i] ? 'Again' : 'Play') + '</em></button>'; }).join('') +
      '<div class="prize"><div class="pv"></div><div><b>' + esc(p.prize.n) + '</b><span>' + (own ? 'Yours to keep, for good.' : 'Finish all ' + t + ' to win this ' + esc(p.prize.k) + '. You keep it for good.') + '</span>' + (own ? '<button class="use">Use it</button>' : '') + '</div></div>' +
      '<button class="sw" role="switch" aria-checked="' + lookOn() + '"><span>' + esc(NOW.s.name) + ' decorations in all games</span><i></i></button></div>';
    dlg(h, function (r, close) {
      r.querySelector('.x').onclick = close; putPreview(r.querySelector('.pv'), p.prize);
      r.querySelectorAll('.pz').forEach(function (b) { b.onclick = function () { start(+b.dataset.i); }; });
      var u = r.querySelector('.use'); if (u) u.onclick = function () { usePrize(); u.textContent = 'In use ✓'; };
      var s = r.querySelector('.sw'); s.onclick = function () { setLook(!lookOn()); s.setAttribute('aria-checked', lookOn()); };
    });
  }
  function usePrize() { var p = pack(); try { p.prize.use(); } catch (e) { console.error(e); } }
  /* A challenge was finished. key is what go() was given, e.g. "xmas26:1". */
  function win(key, wait) {
    if (!G || typeof key !== 'string') return; var m = key.match(/^([a-z]+)(\d+):(\d+)$/); if (!m || !G.packs[m[1]]) return;
    var sid = m[1], yr = m[1] + m[2], i = +m[3], P = G.packs[sid], s = rd(SK), first;
    s.done = s.done || {}; s.done[G.id] = s.done[G.id] || {}; var a = s.done[G.id][yr] = s.done[G.id][yr] || []; first = !a[i]; for (var q = 0; q < P.puzzles.length; q++) a[q] = a[q] ? 1 : 0; a[i] = 1;
    var all = a.filter(Boolean).length >= P.puzzles.length, won = all && !((s.own || {})[G.id] || {})[sid];
    if (won) { s.own = s.own || {}; s.own[G.id] = s.own[G.id] || {}; s.own[G.id][sid] = 1; }
    wr(SK, s); paint(); if (!first && !won) return;
    setTimeout(function () { celebrate(i, a.filter(Boolean).length, P, won); }, wait == null ? 2300 : wait);
  }
  function celebrate(i, n, P, won) {
    var t = P.puzzles.length, nx = NOW ? nextOpen() : -1;
    if (won) dlg('<div class="top">' + CAP + '<h2 style="margin-top:8px">You won the prize!</h2><p>All ' + t + ' ' + (NOW ? esc(NOW.s.name) : 'season') + ' challenges done.</p></div><div class="in c"><div class="pv big"></div><b style="font-size:1.25em;font-weight:800">' + esc(P.prize.n) + '</b><div style="color:var(--mut)">This ' + esc(P.prize.k) + ' is yours to keep.</div><div class="act"><button class="l">Later</button><button class="p">Use it now</button></div></div>', function (r, close) {
      putPreview(r.querySelector('.pv'), P.prize); r.querySelector('.l').onclick = close; r.querySelector('.p').onclick = function () { try { P.prize.use(); } catch (e) { console.error(e); } close(); }; });
    else dlg('<div class="top">' + CAP + '<div class="tr">' + TREE + '</div><h2>Challenge done!</h2><p>' + n + ' of ' + t + '. ' + (t - n === 1 ? 'One more' : t - n + ' more') + ' to win the prize.</p></div><div class="in c"><div class="dots" style="justify-content:center;margin:2px 0 0">' + P.puzzles.map(function (z, k) { return '<i class="' + (doneOf(G.id)[k] ? 'on' : '') + '"></i>'; }).join('') + '</div><div class="act"><button class="l">Close</button>' + (nx >= 0 ? '<button class="p">Next challenge</button>' : '') + '</div></div>', function (r, close) {
      r.querySelector('.l').onclick = close; var p = r.querySelector('.p'); if (p) p.onclick = function () { start(nx); }; });
  }
  function drawCard() {
    var p = pack(); if (!p) return null; var n = count(G.id), t = p.puzzles.length, own = owns(G.id, NOW.id), d = doneOf(G.id);
    var html = '<button class="card">' + CAP + '<span class="tr">' + TREE + '</span><span class="tx"><b>' + esc(NOW.s.title) + '</b><span>' + (own ? 'Prize won: ' + esc(p.prize.n) : 'Finish ' + t + ' to win: ' + esc(p.prize.n)) + '</span><span class="dots">' + p.puzzles.map(function (z, i) { return '<i class="' + (d[i] ? 'on' : '') + '"></i>'; }).join('') + '</span></span><span class="go">' + (own ? 'View' : n ? 'Continue' : 'Play') + '</span></button>';
    var h = host(html); h.style.cssText += ';width:100%;margin:10px 0 12px;grid-column:1/-1;flex:none;text-align:left'; h.shadowRoot.querySelector('.card').onclick = openEvent; return h;
  }
  function place(fresh) {
    if (!G) return; var home = D.querySelector(G.home); if (!home) return;
    dress(home); if (!pack()) return;
    if (card && !fresh && home.contains(card)) return;
    var at = typeof G.after === 'function' ? G.after() : home.querySelector(G.after); if (!at) return;
    var c = drawCard(); if (card) card.remove(); card = c; at.parentNode.insertBefore(card, at.nextSibling);
  }
  function paint() { if (G) place(true); else dress(HOMEPAGE); D.dispatchEvent(new CustomEvent('ctseason')); }
  var HOMEPAGE = false;
  function game(o) {
    G = o; place(true); var q = false;
    new MutationObserver(function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; place(false); }); }).observe(D.querySelector(o.home) || D.body, { childList: true, subtree: true });
  }
  addEventListener('storage', function (e) { if (e.key === PK || e.key === SK || e.key === null) paint(); });
  // prefs changed inside the page itself do not fire "storage", so look again now and then
  var last = ''; setInterval(function () { var p = rd(PK), s = [p.season, light(), calm(), p.big].join(); if (s !== last) { var f = last; last = s; if (f) paint(); } }, 1000);
  window.CTSeason = { now: function () { return NOW && { id: NOW.id, yr: NOW.yr, name: NOW.s.name, title: NOW.s.title, ends: NOW.s.ends }; }, game: game, win: win, owns: owns, count: count, on: lookOn, setLook: setLook, open: openEvent, start: start, art: { tree: TREE, cap: CAP, gift: GIFT },
    homePage: function () { HOMEPAGE = true; dress(true); } };
  if (D.body) dress(HOMEPAGE); else D.addEventListener('DOMContentLoaded', function () { if (!G) dress(HOMEPAGE); });
})();
