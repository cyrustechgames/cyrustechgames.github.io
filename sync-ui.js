/* The "Sync devices" window, used by the front page and Settings. Needs sync.js. Opens with CTSyncUI.open(). */
(function () {
  'use strict';
  var S = window.CTSync; if (!S || !S.available) return;
  var css = document.createElement('style');
  css.textContent = '#ctsy{--g:var(--acc,#f5b942);border:1.5px solid rgba(245,185,66,.55);border-radius:22px;background:#111d3d;color:#f6f2ea;width:min(440px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);overflow:auto;padding:20px;font:17px/1.45 Outfit,system-ui,sans-serif;box-sizing:border-box}' +
    '#ctsy::backdrop{background:rgba(3,8,20,.72)}html.light #ctsy{background:#fff;color:#121a33}html.big #ctsy{font-size:20px}#ctsy *{box-sizing:border-box}' +
    '#ctsy .h{display:flex;align-items:center;gap:10px;margin:0 0 10px}#ctsy h3{margin:0;flex:1;font-size:1.35em;font-weight:800;line-height:1.15}#ctsy p{margin:0 0 12px;color:inherit;opacity:.88}#ctsy .s{font-size:.86em;opacity:.78}' +
    '#ctsy button{font:700 1em Outfit,system-ui,sans-serif;min-height:48px;padding:10px 18px;border-radius:14px;border:1.5px solid color-mix(in srgb,currentColor 24%,transparent);background:color-mix(in srgb,currentColor 7%,transparent);color:inherit;cursor:pointer;touch-action:manipulation}' +
    '#ctsy button.x{width:44px;min-height:44px;height:44px;padding:0;border-radius:50%;font-size:24px;line-height:1}#ctsy button.go{background:linear-gradient(135deg,#f5b942,#ffd36b);border-color:transparent;color:#1a1405}#ctsy button.bad{color:#ff8a8a}html.light #ctsy button.bad{color:#b3261e}#ctsy button:disabled{opacity:.5;cursor:default}' +
    '#ctsy .st{display:grid;gap:10px;margin-top:14px}#ctsy .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#ctsy button small{display:block;font-weight:500;font-size:.82em;opacity:.8;line-height:1.3}' +
    '#ctsy .code{display:block;width:100%;margin:4px 0 12px;padding:16px 8px;text-align:center;border-radius:16px;border:2px dashed #f5b942;background:rgba(245,185,66,.1);font:800 clamp(21px,6.4vw,30px)/1.1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;user-select:all;-webkit-user-select:all;white-space:nowrap}' +
    '#ctsy input{width:100%;min-height:58px;padding:8px;text-align:center;text-transform:uppercase;border-radius:16px;border:2px solid color-mix(in srgb,currentColor 35%,transparent);background:color-mix(in srgb,currentColor 5%,transparent);color:inherit;font:800 clamp(20px,6vw,28px)/1.1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em}#ctsy input::placeholder{opacity:.35}' +
    '#ctsy .er{color:#ff9d9d;font-weight:600;min-height:1.4em;margin:8px 0 0;opacity:1}html.light #ctsy .er{color:#b3261e}#ctsy .ok{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:color-mix(in srgb,currentColor 7%,transparent);margin:0 0 14px}#ctsy .dot{flex:none;width:12px;height:12px;border-radius:50%;background:#4ade80}#ctsy .dot.w{background:#f5b942}#ctsy :focus-visible{outline:3px solid #f5b942;outline-offset:2px}';
  document.head.appendChild(css);
  var d = document.createElement('dialog'); d.id = 'ctsy'; d.setAttribute('aria-label', 'Sync devices'); document.body.appendChild(d);
  d.addEventListener('click', function (e) { if (e.target === d) { var b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } });
  var q = function (s) { return d.querySelector(s); }, screen = '';
  function page(name, title, html) { screen = name; d.innerHTML = '<div class="h"><h3>' + title + '</h3><button type="button" class="x" aria-label="Close">\u00d7</button></div>' + html; q('.x').onclick = function () { d.close(); }; }
  var WORDS = {
    offline: 'No connection just now. Check your internet and try again.',
    busy: 'Sync is having a rest. Your progress is safe on this device; please try again later.',
    slow: 'That was a lot of tries in a row. Wait a minute, then try again.',
    none: 'No progress was found for that code. Check each letter and number.',
    big: 'There is too much saved here to sync.',
    device: 'This device could not save the change. It may be out of storage space.'
  };
  var say = function (e) { return WORDS[e && e.err] || WORDS.busy; };
  function when(t) { var s = Math.round((Date.now() - t) / 1000); return !t ? 'not yet' : s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); }
  function status() { var g = S.get(); if (!g.on) return ''; return g.err ? (g.err === 'offline' ? 'Waiting for a connection' : 'Waiting to try again') : 'Synced ' + when(g.at); }

  function first(err, info) {
    if (!S.supported) return page('no', 'Sync devices', '<p>This browser is too old to sync safely. Update it, or use <b>Back up</b> and <b>Restore</b> to move your progress.</p>');
    page('first', 'Sync devices', (info ? '<div class="ok"><span>' + info + '</span></div>' : '') + '<p>Keep your XP, badges, streaks and unfinished games in step on your phone, tablet and computer. No email or password, just a private code.</p>' +
      '<div class="st"><button type="button" class="go" id="syN">Get my code<small>Start here, on the device you play most</small></button><button type="button" id="syH">I have a code<small>Join this device to your others</small></button></div><p class="er" role="alert"></p>' +
      '<p class="s">Sync is off unless you turn it on. Your progress is scrambled before it leaves this device, so only someone with your code can read it.</p>');
    if (err) q('.er').textContent = err;
    q('#syN').onclick = async function () { var b = this; b.disabled = q('#syH').disabled = true; b.firstChild.textContent = 'Making your code\u2026'; try { await S.start(); on(true); } catch (e) { first(say(e)); } };
    q('#syH').onclick = function () { ask(); };
  }
  function ask(val, err) {
    page('ask', 'Enter your code', '<p>On your other device, open <b>Sync devices</b> to see its code.</p><input id="syC" aria-label="Sync code" placeholder="XXXX-XXXX-XXXX" maxlength="20" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"><p class="er" role="alert"></p><div class="two"><button type="button" id="syB">Back</button><button type="button" class="go" id="syJ" disabled>Join</button></div>');
    var i = q('#syC'), j = q('#syJ'); if (val) i.value = val; if (err) q('.er').textContent = err; j.disabled = !S.validCode(i.value);
    i.oninput = function () { var v = i.value, end = i.selectionStart === v.length; if (end) { var p = S.pretty(v); if (p !== v && v.replace(/[^0-9a-z]/gi, '').length <= 12) i.value = p; } j.disabled = !S.validCode(i.value); q('.er').textContent = ''; };
    i.onkeydown = function (e) { if (e.key === 'Enter' && !j.disabled) j.click(); };
    q('#syB').onclick = function () { first(); };
    j.onclick = async function () {
      var code = i.value; j.disabled = true; j.textContent = 'Looking\u2026';
      try { var f = await S.look(code); if (f.both) return pick(f); await S.join(f, 'add'); on(); } catch (e) { ask(code, say(e)); }
    };
    setTimeout(function () { i.focus(); }, 50);
  }
  // both sides already have XP in the same games: only the player knows whether one is a copy of the other
  function pick(f) {
    var n = function (x) { return Math.round(x).toLocaleString() + ' XP'; };
    page('pick', 'Both have progress', '<p>This device has <b>' + n(f.here) + '</b> and your other devices have <b>' + n(f.there) + '</b>. Did you ever copy progress between them with Back up and Restore' + (f.before ? ', or sync them before' : '') + '?</p>' +
      '<div class="st"><button type="button" id="syA"' + (f.before ? '' : ' class="go"') + '>No, I played them separately<small>Add both together</small></button><button type="button" id="syM"' + (f.before ? ' class="go"' : '') + '>Yes, or I\u2019m not sure<small>Keep the higher score in each game, so nothing counts twice</small></button></div><p class="s" style="margin-top:12px">Badges, stars and unlocks from both are kept either way.</p>');
    var go = async function (mode) { q('#syA').disabled = q('#syM').disabled = true; try { await S.join(f, mode); on(); } catch (e) { ask(f.code, say(e)); } };
    q('#syA').onclick = function () { go('add'); }; q('#syM').onclick = function () { go('max'); };
  }
  function on(fresh) {
    var g = S.get(); if (!g.on) return first('', g.err === 'none' ? 'The online copy was deleted, so sync is off here. Your progress is still on this device.' : '');
    page('on', fresh ? 'Your sync code' : 'Sync is on', (fresh ? '<p>On your other device, open CyrusTech Games, tap your player level, then <b>Sync devices</b> and <b>I have a code</b>.</p>' : '<div class="ok"><span class="dot' + (g.err ? ' w' : '') + '"></span><span id="syS">' + status() + '</span></div><p class="s" style="margin-bottom:4px">Your code, for adding another device:</p>') +
      '<span class="code" id="syK">' + S.pretty(g.code) + '</span><div class="two"><button type="button" id="syY">Copy code</button><button type="button" class="go" id="syG">Sync now</button></div><p class="er" role="status"></p>' +
      '<p class="s"><b>Keep this code somewhere safe, and private.</b> Anyone who has it can see and change your progress, and we can\u2019t recover it if it\u2019s lost.</p>' +
      '<p class="s">On iPhone, the Home Screen app and Safari count as two devices.</p><div class="two"><button type="button" id="syO">Turn off here</button><button type="button" class="bad" id="syD">Delete online copy</button></div>');
    q('#syY').onclick = function () { var b = this, k = S.pretty(g.code); (navigator.clipboard ? navigator.clipboard.writeText(k) : Promise.reject()).then(function () { b.textContent = 'Copied'; }, function () { getSelection().selectAllChildren(q('#syK')); b.textContent = 'Select and copy'; }); };
    q('#syG').onclick = async function () { var b = this; b.disabled = true; b.textContent = 'Syncing\u2026'; await S.sync(); var s = S.get(); if (screen !== 'on') return; if (!s.on) return on(); b.disabled = false; b.textContent = s.err ? 'Try again' : 'All in step'; q('.er').textContent = s.err ? say({ err: s.err }) : ''; };
    q('#syO').onclick = function () { S.stop(); first('', 'Sync is off on this device. Your progress stays here.'); };
    q('#syD').onclick = function () {
      page('del', 'Delete the online copy?', '<p>Sync stops on all your devices. Each one keeps the progress it already has.</p><p class="er" role="alert"></p><div class="two"><button type="button" id="syB">Cancel</button><button type="button" class="bad" id="syX">Delete</button></div>');
      q('#syB').onclick = function () { on(); };
      q('#syX').onclick = async function () { this.disabled = true; try { await S.erase(); first('', 'The online copy is deleted. Your progress stays on this device.'); } catch (e) { this.disabled = false; q('.er').textContent = say(e); } };
    };
  }
  addEventListener('ctsync', function () { var s = d.open && screen === 'on' && q('#syS'); if (s && S.get().on) { s.textContent = status(); q('.dot').className = 'dot' + (S.get().err ? ' w' : ''); } });
  window.CTSyncUI = { open: function () { var g = S.get(); if (g.on || g.err === 'none') on(); else first(); d.showModal(); }, status: status };
})();
