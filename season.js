/* CGR seasons: festive look, challenge packs and prizes, shared by the home page and every game.
   Injected into each game by build.py. Nothing leaves the device.
   - prefs "cyrustech.prefs.v1".season === false switches the festive look off (challenges stay available).
   - "cyrustech.season.v1" = {done:{game:{xmas26:[1,0,1]}}, own:{game:{xmas:1}}}
   A game opts in at the end of its script:
     CTSeason.game({id, home:'#home', after:'.tag', packs:{xmas:{puzzles:[{n,d,go(key)}], prize:{n,k,pv,use}}}})
   and calls CTSeason.win(key) when that challenge is finished. CTSeason.owns(id,'xmas') unlocks the prize.
   A full pack has 7 puzzles and two prizes: prize (after 3, owned as 'newyear') and grand (after all 7, owned as 'newyear7'). */
(function () {
  if (window.CTSeason) return;
  var PK = 'cyrustech.prefs.v1', SK = 'cyrustech.season.v1', D = document;
  function rd(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var ymd = function (d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  /* When each season runs, as [first day, last day], both included. Add a line per season. */
  var SEASONS = {
    xmas: { name: 'Christmas', title: 'Christmas challenges', ends: '26 December', emoji: '🎄', hello: 'Christmas is here',
      gifts: 'like new card backs, boards and pieces', per: 3, prizes: 1,
      runs: function (y) { return [y * 10000 + (y === 2026 ? 1222 : 1211), y * 10000 + 1226]; } },
    // runs over the turn of the year, so y is the year it starts in and the tag is the new year
    newyear: { name: 'New Year', title: 'New Year challenges', ends: '3 January', emoji: '🎆', hello: 'Happy New Year', tag: function (y) { return y + 1; },
      gifts: 'like firework card backs, boards and pieces', per: 7, prizes: 2,
      runs: function (y) { return [y * 10000 + 1227, (y + 1) * 10000 + 103]; } }
  };
  function current() {
    var d = new Date(), t = ymd(d), y = d.getFullYear(), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    var force = local && (location.search.match(/[?&]season=(\w+)/) || [])[1];
    if (force === 'none') return null;
    for (var id in SEASONS) for (var b = 0; b < 2; b++) { var s = SEASONS[id], r = s.runs(y - b);
      if (force ? force === id : t >= r[0] && t <= r[1]) return { id: id, yr: id + String(s.tag ? s.tag(y - b) : y - b).slice(2), s: s }; }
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
  /* New Year: fireworks, falling confetti, a lit city and bunting */
  /* One firework, drawn the same way everywhere: fine trails that droop as they fall, glow from white through the colour, and end
     in twinkling four-point stars. No round dots. o: n trails, seed, tip (star colour), core (colour in the middle), glow 0-1,
     bold (small badges on discs and tiles: a few thick, even trails), hole 0-1 (leave the middle
     clear, for a letter), w (thicker or thinner trails). parts() gives the shapes; svg() and draw() put them on a
     page or a canvas. Games use them through CTSeason.burst. */
  var BURST = (function () {
    var F = function (v) { return Math.abs(v) < .005 ? '0' : String(+v.toFixed(2)); }, uid = 0;
    function star(x, y, s, t, k) { // t = turn, k = waist: thin arms, like a glint on glass
      var o = '', i, a, q = s * (k || .13); for (i = 0; i < 8; i++) { a = t + i * Math.PI / 4; o += (i ? 'L' : 'M') + F(x + Math.sin(a) * (i % 2 ? q : s)) + ' ' + F(y - Math.cos(a) * (i % 2 ? q : s)); } return o + 'Z';
    }
    function parts(x, y, R, c, o) {
      var b = o.bold, n = o.n || (b ? 12 : R < 14 ? 16 : R < 40 ? 26 : 48), s = (o.seed || 7) * 7919 % 2147483647, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; r();
      var trail = '', tip = '', fleck = '', drop = b ? 0 : .2 * R, big = b ? 0 : Math.max(3, Math.round(n / 5));
      var at = function (a, q, t) { return [x + Math.cos(a) * q * t, y - drop * .35 + Math.sin(a) * q * t + drop * t * t * (q / R)]; };
      var streak = function (a, q, t0, t1, w) { // a fine lens shape, bent by the fall
        var A = at(a, q, t0), M = at(a, q, (t0 + t1) / 2), B = at(a, q, t1), X = -Math.sin(a) * w, Y = Math.cos(a) * w, cx = 2 * M[0] - (A[0] + B[0]) / 2, cy = 2 * M[1] - (A[1] + B[1]) / 2;
        return 'M' + F(A[0]) + ' ' + F(A[1]) + 'Q' + F(cx + 2 * X) + ' ' + F(cy + 2 * Y) + ' ' + F(B[0]) + ' ' + F(B[1]) + 'Q' + F(cx - 2 * X) + ' ' + F(cy - 2 * Y) + ' ' + F(A[0]) + ' ' + F(A[1]) + 'Z'; };
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + (i + (b ? 0 : r() * .7 - .35)) * 2 * Math.PI / n, k = b ? i % 2 : i % 3, q = R * (b ? (k ? (o.hole ? .72 : .56) : .82) : k === 0 ? .84 + r() * .12 : k === 1 ? .62 + r() * .16 : .4 + r() * .16), e = at(a, q, 1);
        trail += streak(a, q, o.hole ? o.hole * R / q : b ? .2 : .1 + r() * .08, 1, R * (o.w || 1) * (b ? .06 : n < 20 ? .02 : .0125) * (k === 2 ? .8 : 1));
        tip += star(e[0], e[1], R * (b ? (k ? .13 : .18) : k === 0 ? .055 + r() * .025 : .035 + r() * .02), 0, b ? .24 : .2);
        if (!b && r() < .55) { var g = at(a + Math.PI / n, R * (.45 + r() * .6), 1); fleck += star(g[0], g[1], R * (.02 + r() * .025), 0, .22); }
      }
      for (i = 0; i < big; i++) { var f = at(-Math.PI / 2 + (i + .15 + r() * .6) * 2 * Math.PI / big, R * (.62 + r() * .3), 1); tip += star(f[0], f[1], R * (.11 + r() * .07), 0, .1); }
      var y0 = y - drop * .35; return { y: y0, trail: trail, tip: tip + (o.hole ? '' : star(x, y0, R * (b ? .25 : .2), 0, .15) + star(x, y0, R * (b ? .15 : .1), Math.PI / 4, .28)), fleck: fleck };
    }
    var rgba = function (c, v) { return 'rgba(' + [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }).join() + ',' + F(v) + ')'; };
    function look(c, o) { return { tip: o.tip || '#ffffff', core: o.core || (o.bold ? c : '#fff4cf'), glow: o.glow == null ? (o.bold ? 0 : .38) : o.glow }; }
    function svg(x, y, R, c, o) {
      o = o || {}; var L = look(c, o), P = parts(x, y, R, c, o), id = 'fwg' + (++uid), at = '" gradientUnits="userSpaceOnUse" cx="' + F(x) + '" cy="' + F(P.y) + '" r="' + F(R) + '">';
      return (L.glow ? '<radialGradient id="' + id + 'a' + at + '<stop stop-color="' + c + '" stop-opacity="' + L.glow + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient><path d="M' + F(x - R) + ' ' + F(P.y - R) + 'h' + F(2 * R) + 'v' + F(2 * R) + 'h' + F(-2 * R) + 'z" fill="url(#' + id + 'a)"/>' : '') +
        (o.bold ? '' : '<radialGradient id="' + id + 'b' + at + '<stop offset=".12" stop-color="' + L.core + '"/><stop offset=".55" stop-color="' + c + '"/></radialGradient><path d="' + P.trail + '" fill="none" stroke="' + c + '" stroke-width="' + F(R * .035) + '" opacity=".22"/>') +
        '<path d="' + P.trail + '" fill="' + (o.bold ? c : 'url(#' + id + 'b)') + '"/>' + (P.fleck ? '<path d="' + P.fleck + '" fill="' + (o.tip || '#fff0b8') + '" opacity=".85"/>' : '') + '<path d="' + P.tip + '" fill="' + L.tip + '"/>';
    }
    function draw(k, x, y, R, c, o) {
      o = o || {}; var L = look(c, o), P = parts(x, y, R, c, o), a0 = k.globalAlpha, q; k.save();
      if (L.glow) { q = k.createRadialGradient(x, P.y, 0, x, P.y, R); q.addColorStop(0, rgba(c, L.glow)); q.addColorStop(1, rgba(c, 0)); k.fillStyle = q; k.fillRect(x - R, P.y - R, 2 * R, 2 * R); }
      var T = new Path2D(P.trail); if (!o.bold) { k.globalAlpha = a0 * .22; k.strokeStyle = c; k.lineWidth = R * .035; k.stroke(T); }
      q = k.createRadialGradient(x, P.y, 0, x, P.y, R); q.addColorStop(.12, L.core); q.addColorStop(.55, c); k.globalAlpha = a0; k.fillStyle = q; k.fill(T);
      if (P.fleck) { k.globalAlpha = a0 * .85; k.fillStyle = o.tip || '#fff0b8'; k.fill(new Path2D(P.fleck)); } k.globalAlpha = a0; k.fillStyle = L.tip; k.fill(new Path2D(P.tip)); k.restore();
    }
    return { svg: svg, draw: draw, star: star };
  })();
  function confetti(size, n, big, seed) { var s = seed, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }, o = '', C = ['#ffd24a', '#ff6fae', '#5fd0ff', '#b48cff', '#7ff0b8', '#ffffff'];
    for (var i = 0; i < n; i++) { var x = (r() * (size - 20) + 10).toFixed(1), y = (r() * (size - 20) + 10).toFixed(1), c = C[i % 6], a = Math.round(r() * 180), k = big * (.7 + r() * .6);
      o += '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')" opacity="' + (.45 + r() * .5).toFixed(2) + '">' + (i % 4 === 3 ? '<circle r="' + (k * .42).toFixed(1) + '" fill="' + c + '"/>' : i % 4 === 2 ? '<path d="M' + (-k) + ' 0q' + k / 2 + ' ' + (-k) + ' ' + k + ' 0t' + k + ' 0" fill="none" stroke="' + c + '" stroke-width="' + (k * .3).toFixed(1) + '"/>' : '<rect x="' + (-k / 2).toFixed(1) + '" y="' + (-k / 4).toFixed(1) + '" width="' + k.toFixed(1) + '" height="' + (k / 2).toFixed(1) + '" rx="1" fill="' + c + '"/>') + '</g>'; }
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '">' + o + '</svg>'); }
  function bunting() { var C = ['#ffd24a', '#ff6fae', '#5fd0ff', '#b48cff', '#7ff0b8'], o = '<path d="M0 2Q75 26 150 2M150 2Q225 26 300 2" fill="none" stroke="#d9b45a" stroke-width="2"/>';
    for (var i = 0; i < 10; i++) { var x = 15 + i * 30, u = (x % 150) / 150, y = 2 + 48 * u * (1 - u), k = C[i % 5], a = (u - .5) * -18;
      o += '<g transform="translate(' + x + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(1) + ')"><path d="M-9 0H9L0 19Z" fill="' + k + '"/><path d="M-9 0H0V19Z" fill="#fff" opacity=".28"/><circle cy="6" r="2.2" fill="#fff" opacity=".85"/></g>'; }
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="38">' + o + '</svg>'); }
  function city(lt) { var o = '', s = 77, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    [[lt ? '#cdd3f2' : '#241f5c', 40, 90, .25], [lt ? '#b3bce8' : '#191546', 24, 70, .6]].forEach(function (L, k) { for (var x = 0; x < 1200;) { var w = 38 + Math.round(r() * 44), h = L[1] + r() * L[2] + (k ? 0 : 30); if (x + w > 1200) w = 1200 - x;
        o += '<path d="M' + x + ' 200V' + (200 - h).toFixed(0) + (r() < .3 ? 'L' + (x + w / 2) + ' ' + (200 - h - 16).toFixed(0) + 'L' + (x + w) + ' ' + (200 - h).toFixed(0) : 'H' + (x + w)) + 'V200Z" fill="' + L[0] + '"/>';
        for (var yy = 200 - h + 9; yy < 192; yy += 12) for (var xx = x + 7; xx < x + w - 8; xx += 11) if (r() < L[3] * .6) o += '<rect x="' + xx + '" y="' + yy.toFixed(0) + '" width="5" height="6" rx="1" fill="' + (r() < .8 ? '#ffd98a' : '#9fd6ff') + '" opacity="' + (lt ? .95 : .85) + '"/>';
        x += w + (k ? 6 : 0); } });
    // the clock tower, a minute to twelve
    o += '<path d="M572 200V74L600 30 628 74V200Z" fill="' + (lt ? '#97a2dc' : '#2c2570') + '"/><path d="M572 74 600 30 628 74Z" fill="' + (lt ? '#7d89cf' : '#3b3290') + '"/><circle cx="600" cy="98" r="20" fill="#fff6d8" stroke="#e0a93a" stroke-width="3"/><path d="M600 98V84M600 98 597 83" stroke="#23205a" stroke-width="2.6" stroke-linecap="round"/><circle cx="600" cy="98" r="2" fill="#23205a"/>';
    return enc('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="200" viewBox="0 0 1200 200">' + o + '</svg>'); }
  function works(lt) { var B = function (x, y, R, c, s) { return BURST.svg(x, y, R, c, lt ? { seed: s, tip: '#c97a00', core: '#f0a020', glow: .3 } : { seed: s }); }; return enc('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><g opacity="' + (lt ? .55 : .7) + '">' + B(110, 130, 86, lt ? '#e09a1c' : '#ffc83d', 3) + B(530, 118, 98, lt ? '#e04f98' : '#ff6fae', 5) + B(596, 330, 52, '#a982ff', 12) + B(44, 330, 48, lt ? '#2fb87e' : '#7ff0b8', 21) + '</g></svg>'); }
  var art = {};
  function css() {
    var lt = light(), ny = NOW && NOW.id === 'newyear', k = (ny ? 'n' : '') + (lt ? 'l' : 'd');
    if (ny && !art[k]) art[k] = [confetti(260, 9, 11, 11), confetti(180, 9, 7, 29), city(lt), bunting(), works(lt)];
    if (!art[k]) { var c = lt ? '#7d9bd1' : '#ffffff'; art[k] = [flakes(260, 9, 1.6, 3.2, c, 11), flakes(180, 11, .8, 1.7, c, 29), hills(lt)]; }
    if (!ny) art.g = art.g || garland();
    var a = art[k], g = ny ? a[3] : art.g, T = ny ? (lt ? ['rgba(120,90,230,.18)', 'rgba(240,120,180,.16)'] : ['rgba(118,70,230,.42)', 'rgba(214,60,140,.3)']) : null;
    return '.cts-sc{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;place-self:stretch!important;overflow:hidden;pointer-events:none;z-index:-1;contain:strict}' +
      '.cts-sc.home{background:' + (lt ? 'radial-gradient(70% 45% at 0 0,rgba(214,48,49,.16),transparent 70%),radial-gradient(80% 50% at 100% 100%,rgba(30,140,90,.2),transparent 70%)' : 'radial-gradient(75% 50% at 0 0,rgba(196,30,48,.34),transparent 70%),radial-gradient(85% 55% at 100% 70%,rgba(20,130,82,.34),transparent 72%)') + '}' +
      '.cts-sc.play{background:' + (lt ? 'radial-gradient(70% 40% at 0 0,rgba(214,48,49,.1),transparent 70%),radial-gradient(70% 40% at 100% 100%,rgba(30,140,90,.12),transparent 70%)' : 'radial-gradient(75% 45% at 0 0,rgba(196,30,48,.24),transparent 70%),radial-gradient(85% 50% at 100% 100%,rgba(20,130,82,.26),transparent 72%)') + '}' +
      '.cts-sc i{position:absolute;left:0;right:0;display:block}' +
      '.cts-sc .cts-a{top:-260px;bottom:0;background:' + a[0] + ';animation:ctsF1 19s linear infinite;will-change:transform;opacity:.8}' +
      '.cts-sc .cts-b{top:-180px;bottom:0;background:' + a[1] + ';animation:ctsF2 23s linear infinite;will-change:transform;opacity:.6}' +
      '.cts-sc.play .cts-a{opacity:.55}.cts-sc.play .cts-b{opacity:.45}' +
      (ny ? '.cts-sc.home{background:' + a[4] + ' 50% 0/max(640px,70vw) auto no-repeat,radial-gradient(75% 50% at 0 0,' + T[0] + ',transparent 70%),radial-gradient(85% 55% at 100% 70%,' + T[1] + ',transparent 72%)}.cts-sc.play{background:radial-gradient(75% 45% at 0 0,' + T[0] + ',transparent 70%),radial-gradient(85% 50% at 100% 100%,' + T[1] + ',transparent 72%)}' : '') +
      '.cts-sc .cts-g{top:env(safe-area-inset-top);height:38px;background:' + g + ' 50% 0/300px 38px repeat-x}' +
      '.cts-sc .cts-h{bottom:0;height:min(200px,24vh);background:' + a[2] + ' 50% 100%/auto 100% repeat-x;opacity:' + (lt ? .9 : ny ? .75 : .5) + '}' +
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
  // New Year icon: a gold clock striking twelve in front of a firework
  var CLOCK = '<svg viewBox="0 0 90 100" aria-hidden="true"><defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3bf"/><stop offset=".45" stop-color="#f5b942"/><stop offset="1" stop-color="#a5650c"/></linearGradient><radialGradient id="r" cx=".4" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe9bd"/></radialGradient></defs>' + BURST.svg(45, 36, 36, '#ff8fc4', { seed: 4, n: 26, w: 1.6 }) + BURST.svg(18, 24, 18, '#7fd8ff', { seed: 6, n: 16, w: 1.7 }) + BURST.svg(74, 20, 17, '#ffd24a', { seed: 8, n: 16, w: 1.7 }) +
    '<ellipse cx="45" cy="95" rx="28" ry="4" fill="rgba(0,0,0,.28)"/><path d="m27 88-5 7M63 88l5 7" stroke="#a5650c" stroke-width="5" stroke-linecap="round"/><circle cx="29" cy="36" r="8" fill="url(#t)" stroke="#8a5208" stroke-width=".8"/><circle cx="61" cy="36" r="8" fill="url(#t)" stroke="#8a5208" stroke-width=".8"/><circle cx="45" cy="63" r="30" fill="url(#t)" stroke="#8a5208" stroke-width="1"/><circle cx="45" cy="63" r="23.500" fill="url(#r)" stroke="#a5650c" stroke-width="1"/><g stroke="#3a2a6a" stroke-linecap="round"><path d="M45 42.500v4M45 79.500v4M24.500 63h4M61.500 63h4" stroke-width="2.400"/><path d="M45 63V48" stroke-width="3.200"/><path d="m45 63-1.500-18" stroke-width="1.800"/></g><circle cx="45" cy="63" r="2.800" fill="#c0357f"/></svg>';
  var FLAGS = '<svg class="cap" viewBox="0 0 600 26" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 1Q60 9 120 1T240 1T360 1T480 1T600 1" fill="none" stroke="#f5d489" stroke-width="2"/>' + Array.from({ length: 30 }, function (_, i) { var x = 10 + i * 20, y = 1 + 4 * Math.abs(Math.sin(x / 120 * Math.PI)); return '<path d="M' + (x - 7) + ' ' + y.toFixed(1) + 'h14l-7 15z" fill="' + ['#ffd24a', '#ff6fae', '#5fd0ff', '#b48cff', '#7ff0b8'][i % 5] + '"/><path d="M' + (x - 7) + ' ' + y.toFixed(1) + 'h7v15z" fill="#fff" opacity=".3"/>'; }).join('') + '</svg>';
  var ICON = function () { return NOW && NOW.id === 'newyear' ? CLOCK : TREE; }, TRIM = function () { return NOW && NOW.id === 'newyear' ? FLAGS : CAP; };
  var CSS = ':host{all:initial;display:block;font-family:Outfit,system-ui,-apple-system,sans-serif}*{box-sizing:border-box}button{font:inherit;color:inherit;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}button:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}' +
    '.card{position:relative;display:flex;align-items:center;gap:12px;width:100%;margin:0;padding:22px 14px 12px 12px;border-radius:20px;overflow:hidden;text-align:left;color:#fff;font-size:calc(15px*var(--z,1));background:radial-gradient(60% 120% at 100% 0,rgba(255,215,120,.28),transparent 60%),linear-gradient(120deg,var(--s1,#8f1420),var(--s2,#b3222c) 42%,var(--s3,#0f5a3a));box-shadow:0 10px 24px rgba(0,0,0,.35),inset 0 0 0 1.5px rgba(255,224,138,.65),inset 0 -14px 24px rgba(0,0,0,.22);transition:transform .12s}.card:active{transform:scale(.985)}' +
    '.cap{position:absolute;left:0;right:0;top:0;width:100%;height:20px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}.card>.tr{flex:none;width:58px;height:64px;filter:drop-shadow(0 4px 5px rgba(0,0,0,.35))}.tr svg{width:100%;height:100%;display:block}.tx{flex:1;min-width:0;line-height:1.25}.tx b{display:block;font-size:1.2em;font-weight:800;letter-spacing:-.01em;text-shadow:0 1px 2px rgba(0,0,0,.35)}.tx span{display:block;opacity:.95;margin-top:2px}' +
    '.dots,.tx .dots{display:flex;gap:6px;margin-top:7px}.dots i{width:18px;height:18px;border-radius:50%;background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.55)}.dots i.on{background:radial-gradient(circle at 35% 30%,#fff6cf,#f5b942 55%,#a8660c);box-shadow:0 0 8px rgba(255,214,102,.8)}.go{flex:none;padding:10px 16px;border-radius:99px;font-weight:800;color:#3a1603;background:linear-gradient(180deg,#fff1b8,#f5b942);box-shadow:0 3px 0 #a8660c}' +
    // phones: a slim card, so the game's own Play button stays near the top
    '@media (max-width:520px),(max-height:500px){.card{padding:15px 12px 8px 10px;gap:10px;border-radius:16px;font-size:calc(13.5px*var(--z,1))}.cap{height:14px}.card>.tr{width:36px;height:40px}.tx{line-height:1.2}.tx b{font-size:1.15em}.tx b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tx .dots{margin-top:4px;gap:5px}.dots i{width:12px;height:12px}.top .dots i,.in .dots i{width:18px;height:18px}.go{padding:8px 14px}}';
  var DCSS = 'dialog{position:fixed;inset:0;margin:auto;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto;padding:0;border:0;border-radius:24px;color:var(--ink);background:var(--bg);font-size:calc(16px*var(--z,1));line-height:1.4;box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 0 0 1.5px rgba(245,185,66,.55)}dialog::backdrop{background:rgba(3,8,20,.72)}dialog[open]{animation:pop .28s cubic-bezier(.2,1.3,.4,1)}@keyframes pop{from{transform:scale(.92);opacity:0}}' +
    '.top{position:relative;padding:32px 20px 14px;color:#fff;text-align:center;background:radial-gradient(70% 120% at 50% 0,rgba(255,215,120,.3),transparent 65%),linear-gradient(120deg,var(--s1,#8f1420),var(--s2,#b3222c) 45%,var(--s3,#0f5a3a))}.top .tr{width:84px;height:92px;margin:0 auto;filter:drop-shadow(0 6px 8px rgba(0,0,0,.4))}h2{margin:6px 0 2px;font-size:1.5em;line-height:1.15;font-weight:800}.top p{margin:0;opacity:.95}.in{padding:14px 16px 18px}' +
    '.pz{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 9px;padding:11px 12px;border-radius:16px;text-align:left;color:var(--ink);background:var(--row);box-shadow:inset 0 0 0 1px var(--line)}.pz b{display:block;font-weight:800}.pz span{display:block;color:var(--mut);font-size:.9em}.pz .n{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;font-weight:800;color:#fff;background:radial-gradient(circle at 35% 28%,var(--n1,#ff9c90),var(--n2,#d62839) 50%,var(--n3,#7d0d18))}.pz.ok .n{background:radial-gradient(circle at 35% 28%,#a9f0c6,#1fa063 50%,#0a5232)}.pz .m{flex:1;min-width:0}.pz em{flex:none;font-style:normal;font-weight:800;color:var(--acc)}' +
    '.prize{display:flex;align-items:center;gap:14px;margin:14px 0 4px;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(245,185,66,.22),rgba(245,185,66,.06));box-shadow:inset 0 0 0 1.5px rgba(245,185,66,.6)}.pv{flex:none;width:84px;height:84px;display:grid;place-items:center;border-radius:14px;overflow:hidden}.pv>*{max-width:100%;max-height:100%}.prize b{display:block;font-weight:800}.prize span{display:block;color:var(--mut);font-size:.92em}' +
    '.big{margin:4px auto 10px;width:150px;height:150px}.c{text-align:center}.act{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:14px}.act button,.use{min-height:46px;padding:10px 20px;border-radius:99px;font-weight:800;color:var(--ink);background:var(--row);box-shadow:inset 0 0 0 1.5px var(--line)}.act .p,.use{color:#3a1603;background:linear-gradient(180deg,#fff1b8,#f5b942);box-shadow:0 3px 0 #a8660c}.use{margin-top:7px;min-height:40px;padding:7px 16px}' +
    '.sw{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin-top:10px;padding:10px 4px;background:none;color:var(--ink);text-align:left;font-weight:600}.sw i{flex:none;position:relative;width:50px;height:29px;border-radius:99px;background:rgba(128,140,170,.5)}.sw i::after{content:"";position:absolute;top:3px;left:3px;width:23px;height:23px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true] i{background:#1fa063}.sw[aria-checked=true] i::after{transform:translateX(21px)}.x{position:absolute;top:22px;right:12px;width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.28);font-size:20px;font-weight:700}';
  function vars(e) { var lt = light(); e.style.cssText = 'display:block;--z:' + (big() ? 1.2 : 1) + ';' + (NOW && NOW.id === 'newyear' ? '--s1:#2a1a78;--s2:#5a2aa6;--s3:#a82e78;--n1:#ff9fd0;--n2:#c0357f;--n3:#4a1a86;' : '') + (lt ? '--bg:#fbfcff;--ink:#17213f;--mut:#4a5578;--row:#eef2fb;--line:rgba(18,26,51,.16);--acc:#8a5a00' : '--bg:#111d3d;--ink:#f6f2ea;--mut:#b8c3dc;--row:rgba(255,255,255,.07);--line:rgba(255,255,255,.14);--acc:#ffd36b'); }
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
    var p = pack(); if (!p) return; var d = doneOf(G.id), n = count(G.id), t = p.puzzles.length, Q = prizes(p, NOW.id);
    var h = '<div class="top">' + TRIM() + '<div class="tr">' + ICON() + '</div><h2>' + esc(NOW.s.title) + '</h2><p>' + n + ' of ' + t + ' done · until ' + NOW.s.ends + '</p><button class="x" aria-label="Close">✕</button></div><div class="in">' +
      p.puzzles.map(function (z, i) { return '<button class="pz ' + (d[i] ? 'ok' : '') + '" data-i="' + i + '"><span class="n" style="color:#fff;font-size:1em;display:grid">' + (d[i] ? '✓' : i + 1) + '</span><span class="m" style="color:inherit;font-size:1em"><b>' + esc(z.n) + '</b><span>' + esc(z.d) + '</span></span><em>' + (d[i] ? 'Again' : 'Play') + '</em></button>'; }).join('') +
      Q.map(function (q) { var own = owns(G.id, q.own); return '<div class="prize"><div class="pv"></div><div><b>' + esc(q.p.n) + '</b><span>' + (own ? 'Yours to keep, for good.' : 'Finish ' + (q.at === t ? 'all ' + t : 'any ' + q.at) + ' to win this ' + esc(q.p.k) + '. You keep it for good.') + '</span>' + (own ? '<button class="use">Use it</button>' : '') + '</div></div>'; }).join('') +
      '<button class="sw" role="switch" aria-checked="' + lookOn() + '"><span>' + esc(NOW.s.name) + ' decorations in all games</span><i></i></button></div>';
    dlg(h, function (r, close) {
      r.querySelector('.x').onclick = close; r.querySelectorAll('.prize').forEach(function (e, i) { putPreview(e.querySelector('.pv'), Q[i].p); var u = e.querySelector('.use'); if (u) u.onclick = function () { useIt(Q[i]); r.querySelectorAll('.use').forEach(function (x) { x.textContent = 'Use it'; }); u.textContent = 'In use ✓'; }; });
      r.querySelectorAll('.pz').forEach(function (b) { b.onclick = function () { start(+b.dataset.i); }; });
      var s = r.querySelector('.sw'); s.onclick = function () { setLook(!lookOn()); s.setAttribute('aria-checked', lookOn()); };
    });
  }
  /* the prizes of a pack: [{p, at, own}] = prize, how many challenges it takes, name it is owned under */
  function prizes(P, sid) { return P.grand ? [{ p: P.prize, at: 3, own: sid }, { p: P.grand, at: P.puzzles.length, own: sid + '7' }] : [{ p: P.prize, at: P.puzzles.length, own: sid }]; }
  function useIt(q) { try { q.p.use(); } catch (e) { console.error(e); } }
  /* A challenge was finished. key is what go() was given, e.g. "xmas26:1". */
  function win(key, wait) {
    if (!G || typeof key !== 'string') return; var m = key.match(/^([a-z]+)(\d+):(\d+)$/); if (!m || !G.packs[m[1]]) return;
    var sid = m[1], yr = m[1] + m[2], i = +m[3], P = G.packs[sid], s = rd(SK), first;
    s.done = s.done || {}; s.done[G.id] = s.done[G.id] || {}; var a = s.done[G.id][yr] = s.done[G.id][yr] || []; first = !a[i]; for (var q = 0; q < P.puzzles.length; q++) a[q] = a[q] ? 1 : 0; a[i] = 1;
    var num = a.filter(Boolean).length, had = (s.own || {})[G.id] || {}, won = prizes(P, sid).filter(function (q) { return num >= q.at && !had[q.own]; }).pop();
    if (won) { s.own = s.own || {}; s.own[G.id] = had; prizes(P, sid).forEach(function (q) { if (num >= q.at) had[q.own] = 1; }); }
    wr(SK, s); paint(); if (!first && !won) return;
    setTimeout(function () { celebrate(i, num, P, won, sid); }, wait == null ? 2300 : wait);
  }
  function celebrate(i, n, P, won, sid) {
    var t = P.puzzles.length, nx = NOW && NOW.id === sid ? nextOpen() : -1, d = doneOf(G.id), left = t - n;
    var after = prizes(P, sid).filter(function (q) { return q.at > n; })[0]; // the prize still to play for
    var dots = '<div class="dots" style="justify-content:center;margin:2px 0 0">' + P.puzzles.map(function (z, k) { return '<i class="' + (d[k] ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    // winning the first prize is not the end: show what waits at the end and offer the next challenge
    if (won) dlg('<div class="top">' + TRIM() + '<h2 style="margin-top:8px">You won ' + (won.at < t ? 'a prize' : P.grand ? 'the special prize' : 'the prize') + '!</h2><p>' + (n >= t ? 'All ' + t : n + ' of ' + t) + ' ' + esc(SEASONS[sid].name) + ' challenges done.</p></div><div class="in c"><div class="pv big"></div><b style="font-size:1.25em;font-weight:800">' + esc(won.p.n) + '</b><div style="color:var(--mut)">This ' + esc(won.p.k) + ' is yours to keep.</div><button class="use">Use it now</button>' +
      (after ? '<div class="prize" style="text-align:left"><div class="pv nxp"></div><div><b>Next: the special prize</b><span>' + esc(after.p.n) + '. ' + (left === 1 ? 'One more challenge' : left + ' more challenges') + ' to win it.</span></div></div>' + dots : '') +
      '<div class="act"><button class="l">' + (nx >= 0 ? 'Later' : 'Close') + '</button>' + (nx >= 0 ? '<button class="p">Next challenge</button>' : '') + '</div></div>', function (r, close) {
      putPreview(r.querySelector('.pv.big'), won.p); if (after) putPreview(r.querySelector('.nxp'), after.p);
      var u = r.querySelector('.use'); u.onclick = function () { useIt(won); u.textContent = 'In use ✓'; };
      r.querySelector('.l').onclick = close; var p = r.querySelector('.act .p'); if (p) p.onclick = function () { start(nx); }; });
    else dlg('<div class="top">' + TRIM() + '<div class="tr">' + ICON() + '</div><h2>Challenge done!</h2><p>' + n + ' of ' + t + '. ' + (after ? (after.at - n === 1 ? 'One more' : after.at - n + ' more') + ' to win the ' + (P.grand && after.at === t ? 'special ' : '') + 'prize.' : '') + '</p></div><div class="in c">' + dots + '<div class="act"><button class="l">Close</button>' + (nx >= 0 ? '<button class="p">Next challenge</button>' : '') + '</div></div>', function (r, close) {
      r.querySelector('.l').onclick = close; var p = r.querySelector('.p'); if (p) p.onclick = function () { start(nx); }; });
  }
  function drawCard() {
    var p = pack(); if (!p) return null; var n = count(G.id), t = p.puzzles.length, Q = prizes(p, NOW.id), next = Q.filter(function (q) { return !owns(G.id, q.own); })[0], own = !next, d = doneOf(G.id);
    var html = '<button class="card">' + TRIM() + '<span class="tr">' + ICON() + '</span><span class="tx"><b>' + esc(NOW.s.title) + '</b><span>' + (own ? (Q.length > 1 ? 'Both prizes won' : 'Prize won: ' + esc(p.prize.n)) : 'Finish ' + next.at + ' to win: ' + esc(next.p.n)) + '</span><span class="dots">' + p.puzzles.map(function (z, i) { return '<i class="' + (d[i] ? 'on' : '') + '"></i>'; }).join('') + '</span></span><span class="go">' + (own ? 'View' : n ? 'Continue' : 'Play') + '</span></button>';
    var h = host(html); h.style.cssText += ';width:100%;margin:8px 0 10px;grid-column:1/-1;flex:none;text-align:left'; h.shadowRoot.querySelector('.card').onclick = openEvent; return h;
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
  D.addEventListener('visibilitychange', function () { if (D.hidden) return; var n = current(); if ((n && n.yr) === (NOW && NOW.yr)) return; if (G && window.CTGame && !CTGame.inMenu()) return; location.reload(); });
  // prefs changed inside the page itself do not fire "storage", so look again now and then
  var last = ''; setInterval(function () { var p = rd(PK), s = [p.season, light(), calm(), p.big].join(); if (s !== last) { var f = last; last = s; if (f) paint(); } }, 1000);
  window.CTSeason = { burst: BURST, now: function () { return NOW && { id: NOW.id, yr: NOW.yr, name: NOW.s.name, title: NOW.s.title, ends: NOW.s.ends, hello: NOW.s.hello, gifts: NOW.s.gifts, per: NOW.s.per, prizes: NOW.s.prizes }; }, name: function (k) { var m = SEASONS[String(k).match(/^[a-z]*/)[0]]; return m ? m.name : 'Season'; }, emoji: function (k) { var m = SEASONS[String(k).match(/^[a-z]*/)[0]]; return m ? m.emoji : '🏅'; }, game: game, win: win, owns: owns, count: count, on: lookOn, setLook: setLook, open: openEvent, start: start, art: { get tree() { return ICON(); }, get cap() { return TRIM(); }, gift: GIFT },
    homePage: function () { HOMEPAGE = true; dress(true); } };
  if (D.body) dress(HOMEPAGE); else D.addEventListener('DOMContentLoaded', function () { if (!G) dress(HOMEPAGE); });
})();
