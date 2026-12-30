/* CGR hub helper: injected into every game page by build.py.
   Adds a link back to the games home, records the last game played, and
   registers the offline service worker. No tracking: everything stays on the device. */
(function () {
  var slug = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  try {
    var k = 'cyrustech.hub.v1', h = JSON.parse(localStorage.getItem(k) || '{}');
    h.last = slug; h.plays = h.plays || {}; h.plays[slug] = (h.plays[slug] || 0) + 1;
    h.recent = [slug].concat((h.recent || []).filter(function (x) { return x !== slug; })).slice(0, 8);
    localStorage.setItem(k, JSON.stringify(h));
  } catch (e) {}
  var LINK = '<a class="ct-home" href="../" aria-label="Back to all CGR games"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h5v-5.5h3V20h5V9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Home</span></a>' +
    '<button type="button" class="ct-back" hidden aria-label="Back to this game\'s menu"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Back</span></button>' +
    '<button type="button" class="ct-fav" hidden aria-pressed="false" aria-label="Add this game to your favourites" title="Favourite"><span class="ct-st">\u2606</span></button>';
  var css = document.createElement('style');
  css.textContent = '.brand:has(.ct-home){display:flex!important;align-items:center;gap:8px;flex-wrap:nowrap;line-height:1;opacity:1!important}' +
    'a.ct-home,button.ct-back{display:inline-flex;align-items:center;gap:6px;min-height:44px;min-width:44px;padding:0 16px 0 12px;margin:2px 0;border-radius:999px;' +
    'background:color-mix(in srgb,currentColor 14%,transparent);border:1.5px solid color-mix(in srgb,currentColor 35%,transparent);' +
    'color:inherit;height:auto!important;font:700 16px/1 Outfit,system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;text-decoration:none;white-space:nowrap;' +
    '-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:background .15s,transform .1s;box-sizing:border-box}' +
    'button.ct-back{padding:0 16px 0 10px!important;cursor:pointer;appearance:none;-webkit-appearance:none;background:color-mix(in srgb,currentColor 14%,transparent)!important;border:1.5px solid color-mix(in srgb,currentColor 35%,transparent)!important;box-shadow:none!important;color:inherit!important;min-height:44px!important;height:auto!important;width:auto!important;border-radius:999px!important;margin:2px 0!important}button.ct-back[hidden]{display:none!important}' +
    'a.ct-home svg,button.ct-back svg{width:18px!important;height:18px!important;flex:none;margin:0!important}a.ct-home span,button.ct-back span{font:700 16px/1 Outfit,system-ui,-apple-system,sans-serif!important;color:inherit!important;background:none!important;-webkit-text-fill-color:currentColor!important}' +
    // phones: icon-only buttons in the game's top bar, so the score and tools have room
    'header a.ct-home,header button.ct-back{flex:none}' +
    '@media (max-width:520px),(max-height:500px){header .brand:has(.ct-home){gap:6px}header a.ct-home,header button.ct-back{width:44px!important;padding:0!important;justify-content:center;gap:0}header a.ct-home span,header button.ct-back span{display:none}header a.ct-home svg,header button.ct-back svg{width:21px!important;height:21px!important}}' +
    // light mode: pale gold on white is too faint to read
    (/^(bubble-pop|mallet-garden|water-sort|starfish-cove|harpoon-ahoy)$/.test(slug) ? '' : // these keep dark scenery behind the buttons in light mode too
    ':is(body,html):is(.light,[data-mode=light]) :is(a.ct-home,button.ct-back){color:#7a4a00!important}') +
    'a.ct-home:hover,button.ct-back:hover{background:color-mix(in srgb,currentColor 24%,transparent)}a.ct-home:active,button.ct-back:active{transform:scale(.95)}' +
    'a.ct-home:focus-visible,button.ct-back:focus-visible{outline:3px solid currentColor;outline-offset:2px}';
  css.textContent += 'button.ct-fav{display:inline-grid!important;place-items:center;width:44px!important;height:44px!important;min-width:44px;padding:0!important;margin:2px 0!important;border-radius:50%!important;cursor:pointer;appearance:none;-webkit-appearance:none;' +
    'background:rgba(6,11,26,.45)!important;border:1.5px solid rgba(255,211,107,.75)!important;box-shadow:none!important;color:#ffd36b!important;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:transform .1s}' +
    'button.ct-fav[hidden]{display:none!important}button.ct-fav:active{transform:scale(.92)}button.ct-fav .ct-st{font:400 24px/1 system-ui,-apple-system,sans-serif!important;color:inherit!important;-webkit-text-fill-color:currentColor!important;background:none!important}' +
    'button.ct-fav[aria-pressed=true]{background:linear-gradient(135deg,#f5b942,#ffd36b)!important;border-color:transparent!important;color:#1a1405!important}' +
    '.ct-toast{position:fixed;left:50%;width:max-content;max-width:90vw;text-align:center;top:calc(env(safe-area-inset-top) + 64px);transform:translateX(-50%);z-index:99999;padding:10px 18px;border-radius:99px;background:#111d3d;color:#f6f2ea;font:600 16px/1.2 Outfit,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(245,185,66,.6);pointer-events:none;transition:opacity .3s}';
  document.head.appendChild(css);
  // Favourite star: the same list as the front page's Favourites line (cyrustech.home.v1 {fav:[slugs]})
  var HK = 'cyrustech.home.v1';
  function homeData() { try { return JSON.parse(localStorage.getItem(HK)) || {}; } catch (e) { return {}; } }
  function isFav() { var f = homeData().fav; return Array.isArray(f) && f.indexOf(slug) >= 0; }
  function toast(t) { var old = document.querySelector('.ct-toast'); if (old) old.remove(); var d = document.createElement('div'); d.className = 'ct-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.style.opacity = '0'; }, 1600); setTimeout(function () { d.remove(); }, 2000); }
  function paintFav() {
    var on = isFav(), bs = document.querySelectorAll('button.ct-fav');
    for (var i = 0; i < bs.length; i++) { bs[i].setAttribute('aria-pressed', on); bs[i].setAttribute('aria-label', on ? 'Remove this game from your favourites' : 'Add this game to your favourites'); bs[i].firstChild.textContent = on ? '\u2605' : '\u2606'; }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.ct-fav'); if (!b || !slug) return;
    e.preventDefault(); e.stopPropagation();
    var d = homeData(), f = Array.isArray(d.fav) ? d.fav : [], on = f.indexOf(slug) >= 0;
    d.fav = on ? f.filter(function (x) { return x !== slug; }) : f.concat(slug);
    try { localStorage.setItem(HK, JSON.stringify(d)); } catch (err) {}
    paintFav(); toast(on ? 'Removed from Favourites' : '\u2605 Added to Favourites on the home page');
  }, true);
  addEventListener('storage', function (e) { if (e.key === HK) paintFav(); });
  function linkAll() {
    var bs = document.querySelectorAll('.brand');
    var added = false;
    for (var i = 0; i < bs.length; i++) if (!bs[i].querySelector('a')) { bs[i].innerHTML = LINK; added = true; }
    if (added) { paintFav(); updateBack(); }
    return bs.length;
  }
  // Back goes to the game's own menu. Games opt in with window.CTGame = { menu: fn, inMenu: fn returning true on the menu }.
  function backOK() { var g = window.CTGame; if (!g || typeof g.menu !== 'function') return false; try { return !(g.inMenu && g.inMenu()); } catch (e) { return true; } }
  function updateBack() {
    var ok = backOK(), bs = document.querySelectorAll('button.ct-back'); for (var i = 0; i < bs.length; i++) bs[i].hidden = !ok;
    // the star shows on the game's own menu screen only, never during play
    var fs = document.querySelectorAll('button.ct-fav'); for (var j = 0; j < fs.length; j++) fs[j].hidden = ok || !slug;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.ct-back'); if (!b) return;
    e.preventDefault(); try { window.CTGame.menu(); } catch (err) {} setTimeout(updateBack, 50);
  });
  /* ---------- Sound panel ----------
     Every speaker button in every game (#mute, #hmute, #snd, #msnd, #hm, #fxB) opens this one panel, so game sounds,
     music, tune and volume can all be changed during play. New games only need a visible speaker button with id "mute".
     Prefs (cyrustech.prefs.v1): mute, music, musicTrack, musicVolume, plus
     sfx:false = game sounds off while music plays (ignored when music is off, "mute" covers that) and sfxVolume 0..1. */
  var PK = 'cyrustech.prefs.v1', SPK = '#mute,#hmute,#snd:not(.opt):not(.dno *),#msnd,button#hm,#fxB', gains = [], gmap = new WeakMap();
  function getP() { try { return JSON.parse(localStorage.getItem(PK)) || {}; } catch (e) { return {}; } }
  function setP(o) {
    var p = getP(); for (var k in o) { if (o[k] === null) delete p[k]; else p[k] = o[k]; }
    try { localStorage.setItem(PK, JSON.stringify(p)); } catch (e) {}
    levels(); paintMuted();
    // games already re-read the shared settings when another tab changes them, so tell this page the same way
    try { window.dispatchEvent(new StorageEvent('storage', { key: PK })); } catch (e) {}
    try { window.CTMusic && CTMusic.sync(); } catch (e) {}
  }
  function musicOn(p) { return !!p.music && !p.mute; }
  function fxOn(p) { return !p.mute && !(p.sfx === false && p.music); }
  function vol(v, d) { return typeof v === 'number' ? Math.max(0, Math.min(1, v)) : d; }
  function levels() { var p = getP(), v = p.sfx === false && p.music ? 0 : vol(p.sfxVolume, 1); gains.forEach(function (g) { if (g.gain.value !== v) g.gain.value = v; }); }
  // Game sounds reach the speakers through one gain per audio context; the shared music has its own context and volume.
  if (window.AudioNode) {
    var conn = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to) {
      var c = this.context;
      if (!(window.AudioDestinationNode && to instanceof AudioDestinationNode) || c.__ctMusic || (window.OfflineAudioContext && c instanceof OfflineAudioContext)) return conn.apply(this, arguments);
      var g = gmap.get(c); if (!g) { g = c.createGain(); conn.call(g, to); gmap.set(c, g); gains.push(g); levels(); }
      conn.call(this, g); return to;
    };
    document.addEventListener('click', function () { setTimeout(levels, 0); }, true);
  }
  // Hold the game while the panel is open. Returns true if the game is now paused.
  function holdGame() {
    var g = window.CTGame; if (g && !backOK()) return;
    var b = document.querySelector('#pause,#pauseB'); if (!b || b.disabled || !b.checkVisibility || !b.checkVisibility()) return;
    if (slug === 'sudoku' && !getP().timer) return; // no clock running
    var pz = document.getElementById('pz'), t = window.__tt && window.__tt.G;
    if (/resume/i.test(b.textContent + (b.getAttribute('aria-label') || '')) || (pz && pz.classList.contains('show')) || (t && t.paused)) return;
    b.click();
    try { window.CTMusic && CTMusic.resume(); } catch (e) {} // so a tune can be heard while choosing it
    return pz && pz.classList.contains('show') ? b : null;
  }
  var host = null, dlg, holdT, again = null, blipC = null;
  function blip() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; blipC = blipC || new A(); if (blipC.state !== 'running') blipC.resume();
      [659, 988].forEach(function (f, i) { var o = blipC.createOscillator(), g = blipC.createGain(), t = blipC.currentTime + .02 + i * .1; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g); g.connect(blipC.destination); o.start(t); o.stop(t + .55); });
    } catch (e) {}
  }
  var SPKON = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>', NOTE = '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
  function ic(p) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function build() {
    host = document.createElement('div'); host.className = 'ct-sound'; var r = host.attachShadow({ mode: 'open' });
    var tr = (window.CTMusic && CTMusic.tracks) || [];
    r.innerHTML = '<style>:host{all:initial}*{box-sizing:border-box;font-family:Outfit,system-ui,-apple-system,sans-serif}' +
      'dialog{--bg:#111d3d;--ink:#f6f2ea;--dim:#aab6d8;--row:#1c2b55;--gold:#f5b942;--line:rgba(255,255,255,.14);width:min(400px,calc(100vw - 24px));max-height:calc(100dvh - 20px);overflow:auto;overscroll-behavior:contain;margin:auto;padding:16px;border:1.5px solid rgba(245,185,66,.55);border-radius:24px;background:var(--bg);color:var(--ink);box-shadow:0 24px 70px rgba(0,0,0,.55);font-size:17px;-webkit-tap-highlight-color:transparent}' +
      'dialog.light{--bg:#fffdf8;--ink:#15254d;--dim:#56638a;--row:#eef2fb;--gold:#f5b942;--line:rgba(21,37,77,.18)}dialog.big{font-size:20px}dialog::backdrop{background:rgba(6,11,26,.6)}' +
      'h2{margin:0;font-size:1.3em;font-weight:800;flex:1}.h{display:flex;align-items:center;margin-bottom:12px}button{font-size:1em;font-weight:700;color:inherit;cursor:pointer;border:0;touch-action:manipulation}' +
      '.x{width:44px;height:44px;border-radius:50%;background:var(--row);font-size:24px;line-height:1}.c{background:var(--row);border-radius:18px;padding:4px 14px 10px;margin-bottom:10px}' +
      '.sw{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:0;background:none;text-align:left}.sw b{flex:1}.sw i{flex:none;width:54px;height:32px;border-radius:99px;background:var(--line);position:relative;transition:background .15s}.sw i:after{content:"";position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.4);transition:transform .15s}.sw[aria-checked=true] i{background:var(--gold)}.sw[aria-checked=true] i:after{transform:translateX(22px)}' +
      'label{display:flex;align-items:center;gap:12px;color:var(--dim);font-size:.88em;font-weight:600}input{flex:1;min-width:0;height:36px;margin:0;accent-color:var(--gold)}' +
      '.t{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.t button{flex:1 1 auto;min-height:44px;padding:0 12px;border-radius:14px;background:var(--bg);border:1.5px solid var(--line);font-size:.92em}.t button[aria-pressed=true]{border-color:var(--gold);background:var(--gold);color:#1a1405}' +
      '.m{width:100%;min-height:50px;border-radius:16px;background:none;border:1.5px solid var(--line)}button:focus-visible,input:focus-visible{outline:3px solid var(--gold);outline-offset:2px}' +
      '@media (orientation:landscape) and (max-height:500px){dialog{width:min(700px,calc(100vw - 24px));padding:12px 14px}.h{margin-bottom:6px}.g{display:grid;grid-template-columns:1fr 1.5fr;gap:10px}.g .c:nth-child(2){grid-row:span 2}.c{margin:0}.m{align-self:end}}' +
      '@media (prefers-reduced-motion:reduce){*{transition:none!important}}</style>' +
      '<dialog aria-label="Sound and music"><div class="h"><h2>Sound and music</h2><button type="button" class="x" aria-label="Close">\u00d7</button></div><div class="g">' +
      '<div class="c"><button type="button" class="sw" id="f" role="switch">' + ic(SPKON) + '<b>Game sounds</b><i></i></button><label>Volume<input type="range" id="fv" min="0" max="100" step="5" aria-label="Game sounds volume"></label></div>' +
      '<div class="c"><button type="button" class="sw" id="u" role="switch">' + ic(NOTE) + '<b>Music</b><i></i></button><label>Volume<input type="range" id="uv" min="0" max="100" step="5" aria-label="Music volume"></label><div class="t" role="group" aria-label="Tune">' +
      tr.map(function (t) { return '<button type="button" data-t="' + t.id + '">' + t.name + '</button>'; }).join('') + '</div></div><button type="button" class="m" id="m"></button></div></dialog>';
    document.body.appendChild(host); dlg = r.querySelector('dialog');
    var q = function (s) { return r.querySelector(s); };
    // nothing done in the panel may reach the game underneath
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'click', 'keydown', 'keyup', 'wheel', 'input', 'change'].forEach(function (e) { host.addEventListener(e, function (v) { v.stopPropagation(); }, { passive: true }); });
    function put(fx, mu) { setP(fx || mu ? { mute: false, music: mu, sfx: fx ? null : false } : { mute: true, music: false, sfx: null }); paintPanel(); }
    q('#f').onclick = function () { var p = getP(), on = !fxOn(p); put(on, musicOn(p)); if (on) blip(); };
    q('#u').onclick = function () { var p = getP(); put(fxOn(p), !musicOn(p)); };
    q('#fv').onchange = function () { var p = getP(); setP({ sfxVolume: this.value / 100 }); if (!fxOn(p)) put(true, musicOn(p)); blip(); };
    q('#uv').oninput = function () { setP({ musicVolume: this.value / 100 }); };
    q('.t').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var p = getP(), fx = fxOn(p); if (!musicOn(p)) put(fx, true); setP({ musicTrack: b.dataset.t }); paintPanel(); };
    q('#m').onclick = function () { setP({ mute: !getP().mute }); paintPanel(); };
    q('.x').onclick = function () { dlg.close(); };
    dlg.onclick = function (e) { if (e.target === dlg) { var b = dlg.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dlg.close(); } };
    dlg.addEventListener('close', function () { if (again) { var b = again; again = null; b.click(); } });
  }
  function paintPanel() {
    var p = getP(), r = host.shadowRoot, q = function (s) { return r.querySelector(s); };
    q('#f').setAttribute('aria-checked', fxOn(p)); q('#u').setAttribute('aria-checked', musicOn(p));
    q('#fv').value = vol(p.sfxVolume, 1) * 100; q('#uv').value = vol(p.musicVolume, .4) * 100;
    var cur = p.musicTrack || 'piano', b = r.querySelectorAll('.t button'); for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', b[i].dataset.t === cur);
    q('#m').textContent = p.mute ? 'Turn sound back on' : 'Mute everything';
    dlg.classList.toggle('light', !!document.querySelector(':is(body,html):is(.light,[data-mode=light])')); dlg.classList.toggle('big', !!p.big);
  }
  function openPanel() { if (!host) build(); if (dlg.open) return; again = null; hold(); paintPanel(); dlg.showModal(); clearInterval(holdT); holdT = setInterval(function () { if (dlg.open) hold(); else clearInterval(holdT); }, 200); }
  // keeps trying while the panel is open: some games can only be paused once their 3-2-1 countdown is over
  function hold() { again = holdGame() || again; }
  window.CTSound = { open: openPanel };
  document.addEventListener('click', function (e) {
    if (!e.isTrusted || !e.target.closest) return; var b = e.target.closest(SPK); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); openPanel();
  }, true);
  // The speaker button always stays easy to see. Muted = white on red in every game (many games used to fade it out).
  css.textContent += ':is(' + SPK + '){opacity:1!important}html.ct-muted :is(' + SPK + '){background:#c4283a!important;border-color:#fff!important;color:#fff!important;opacity:1!important}html.ct-muted :is(' + SPK + ') svg{color:#fff!important;opacity:1!important}' +
    // the smallest speaker buttons, made easier to hit
    (/^(snake|mahjong|sudoku|mines)$/.test(slug) ? ':is(#mute,#snd:not(.opt)){min-width:40px!important;min-height:40px!important}' : '');
  function paintMuted() { document.documentElement.classList.toggle('ct-muted', !!getP().mute); }
  function labelSpeakers() { paintMuted(); var b = document.querySelectorAll(SPK), t = 'Sound and music options'; for (var i = 0; i < b.length; i++) if (b[i].getAttribute('aria-label') !== t) { b[i].setAttribute('aria-label', t); b[i].title = t; b[i].removeAttribute('aria-pressed'); } }
  function addHome() {
    if (!linkAll()) {
      var a = document.createElement('a');
      a.href = '../'; a.textContent = '\u2039 Games'; a.setAttribute('aria-label', 'All CGR games');
      a.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 6px);left:8px;z-index:9999;padding:4px 10px;border-radius:99px;background:rgba(0,0,0,.35);color:#fff;font:600 13px Outfit,system-ui,sans-serif;text-decoration:none';
      document.body.appendChild(a);
    }
    // Games may add title screens later; link their CGR labels too.
    new MutationObserver(function () { linkAll(); }).observe(document.body, { childList: true, subtree: true });
    updateBack(); labelSpeakers(); setInterval(function () { updateBack(); labelSpeakers(); }, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addHome); else addHome();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});
  }
})();
