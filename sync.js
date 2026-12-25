/* CyrusTech Games sync: keeps progress in step between a player's devices. Off unless the player turns it on.
   Loaded first in every page (build.py), before a game reads its saved data.

   How it works
   - A 12-letter code is turned (on the device) into an id and an encryption key. Only the id and scrambled data are sent.
   - "base" is each item as this device last shared it. Changes made on both sides since then are combined (merge3),
     so two devices played apart both keep what they earned.
   - A running game holds its progress in memory, so news for it waits in "inbox" and is put in place the next time
     that game opens (before it reads anything) or from the front page when the game isn't open.
   - Per-device choices (cyrustech.prefs.v1 and the LOCAL fields) are never shared.
   State is in "ctsync.v1"; the name keeps it out of Back up, Restore and Reset. */
(function (root) {
  'use strict';
  var API = 'https://sync.cyrustechgames.workers.dev/', GAMES = {"frequent-flier": ["cyrustech.flier*"], "solitaire": ["cyrustech.solitaire*"], "sudoku": ["cyrustech.sudoku*"], "mines": ["ct-mines*", "ct-profile", "cyrustech.mines*"], "mahjong": ["cyrustech.mahjong*"], "snake": ["cyrustech.snake*"], "chess": ["cyrustech.chess*", "ct-chess*"], "draughts": ["cyrustech.draughts*", "ct-draughts*"], "four-in-a-row": ["ct-four*", "cyrustech.four*"], "go": ["cyrustech.go*"], "block-puzzle": ["cyrustech.blocks*"], "2048": ["cyrustech.2048*"], "reversi": ["cyrustech.reversi*"], "chinese-checkers": ["cyrustech.chinesecheckers*"], "code-breaker": ["cyrustech.masterbrain*"], "word-search": ["cyrustech.wordsearch*"], "tic-tac-toe": ["cyrustech.tictactoe*"], "slice-and-juice": ["cyrustech.juice*"], "water-sort": ["cyrustech.colourpour*"], "neon-pipes": ["cyrustech.neonpipes*"], "bubble-pop": ["cyrustech.bubblepop*"], "crossword": ["cyrustech.crossword*"], "river-crossing": ["cyrustech.rivercrossing*"], "rooftop-rumpus": ["cyrustech.rumpus*"], "pool-and-snooker": ["cyrustech.poolsnooker*"], "turbo-showdown": ["cyrustech.tinytarmac*"], "toybox-defence": ["cyrustech.toybox*"], "word-grid": ["cyrustech.wordgrid*"], "mallet-garden": ["cyrustech.malletgarden*"], "blackjack": ["cyrustech.blackjack*"], "starfish-cove": ["cyrustech.rockpool*"], "last-squad": ["cyrustech.lastsquad*"], "harpoon-ahoy": ["cyrustech.harpoon*"]}, SK = 'ctsync.v1', TK = 'ctsync.t';

  /* ---------------- combining two copies ---------------- */
  var words = function (s) { var o = Object.create(null); s.split(' ').forEach(function (w) { o[w] = 1; }); return o; };
  // stay on each device: sound, vibration, sizes and controls that suit one screen
  var LOCAL = words('sound music snd haptic bsize pad ctl ctrl zoom kb side fit look big rw rmPref seenHelp');
  // running totals: what each device added is added together
  var ADD = words('xp played games wins won losses lost draws total solved words rare merges moves hands hw hl ht bj dbl spl dec ok livesN trN ' +
    'lines perfects popped dropped shots hops pass fruits glasses calmFruits hits taps golds bombs kings safe berries bottles bigW mystW pours ' +
    'joined metres perfect trips pots sher zen duo duoN pzSolved capTot flipTot bonus secrets pure zenBoards stars hearts bosses km ot two md sp spAll cups no winsD lands soft air rings ' +
    'earned spent junk caught');
  // tables where every number inside is a running total
  var ADDMAP = words('games rec tiles days dist bwins ds dl lens kills rides solves st sliced found weak vs cups winsD dd plays friends sw modes q packs hw dex');
  // choices that only make sense together: the newest set wins whole
  var WHOLE = words('perks opts cfg custom as gset sel names cup ghost dpar tb pre o');
  var RUN = words('row cleanRow run ws cur row3 rating next id');
  var LOW = { 'ct-mines': words('best'), 'cyrustech.sudoku.profile.v1': words('best'), 'cyrustech.masterbrain.profile.v1': words('best g'), 'cyrustech.tinytarmac.profile.v1': words('best'), 'cyrustech.chinesecheckers.profile.v1': words('solo mv'), '*': words('bt bestT') };
  var EACH = words('best wins up winsD dd done sea s'); // lists where each place has its own meaning
  var ATOMIC = /\.save\.v1$|^cyrustech\.(chess|draughts|mahjong|solitaire|sudoku)\.v1$|^ct-four-v1$|^ct-mines-save$/;
  var isO = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function stable(x) {
    if (Array.isArray(x)) return '[' + x.map(function (v) { return v === undefined ? 'null' : stable(v); }).join(',') + ']';
    if (isO(x)) return '{' + Object.keys(x).sort().filter(function (k) { return x[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + stable(x[k]); }).join(',') + '}';
    return JSON.stringify(x);
  }
  var same = function (a, b) { return a === b || (a !== undefined && b !== undefined && stable(a) === stable(b)); };
  function parse(s) { try { return JSON.parse(s); } catch (e) { return undefined; } }
  // The shared form of a saved item: per-device fields taken out, always written the same way.
  function canon(key, str) {
    if (str == null) return null;
    if (ATOMIC.test(key)) return str;
    var o = parse(str); if (o === undefined) return str;
    if (isO(o)) { var c = {}; for (var k in o) if (!LOCAL[k]) c[k] = o[k]; o = c; }
    return stable(o);
  }
  function dayNo(s) { return typeof s === 'string' && /^\d{4}-\d\d?-\d\d?/.test(s) ? Math.round(Date.UTC(+s.split('-')[0], s.split('-')[1] - 1, parseInt(s.split('-')[2], 10)) / 864e5) : null; }
  function low(ctx, path) { var a = LOW[ctx.key] || {}; return path.some(function (p) { return a[p] || LOW['*'][p]; }); }
  function num(ctx, path, b, l, r) {
    var leaf = path[path.length - 1], top = path.length === 1, inMap = path[0] !== 'daily' && path.slice(0, -1).some(function (p) { return ADDMAP[p]; });
    if (low(ctx, path)) return l > 0 && r > 0 ? Math.min(l, r) : Math.max(l, r); // records where less is better; 0 = none yet
    if (path[0] === 'pw') return typeof b === 'number' ? Math.max(0, Math.min(9, l + r - b)) : Math.max(l, r); // tools in stock, 9 at most
    if (path[0] === 'wk' && path[1] === 'p' && typeof b === 'number' && !/^(long|score)$/.test(leaf)) return Math.max(0, l + r - b); // this week's goals
    // whole words only: "hits" and "octopus" are not records
    if (/^(best|max|top|hi|long)(?![a-z])|^longest$|(Best|Max)$|^(bs|cs|ls|wsb)$/.test(leaf) || /^(best|hi|bestW|bestTile)$/.test(path[0])) return Math.max(l, r);
    if (RUN[leaf]) return ctx.pick(l, r);
    if (inMap || (ADD[leaf] && path[0] !== 'daily' && path[0] !== 'lv')) {
      if (typeof b === 'number') return Math.max(0, Math.round((l + r - b) * 1e6) / 1e6);
      return ctx.mode === 'max' ? Math.max(l, r) : Math.round((l + r) * 1e6) / 1e6;
    }
    return top && !/^(jmax|mzMax|memR|tut|pz|bookMs|seaAll|clean|expert|unlockZ|up)$/.test(leaf) ? ctx.pick(l, r) : Math.max(l, r);
  }
  function list(ctx, path, b, l, r) {
    var leaf = path[path.length - 1], nums = function (a) { return a.every(function (x) { return typeof x === 'number'; }); };
    if ((EACH[leaf] || path.some(function (p) { return p === 'dd' || p === 'done' || p === 'sea'; })) && nums(l) && nums(r)) {
      var out = [], n = Math.max(l.length, r.length), bb = Array.isArray(b) ? b : [];
      for (var i = 0; i < n; i++) out.push(i >= l.length ? r[i] : i >= r.length ? l[i] : same(l[i], bb[i]) ? r[i] : same(r[i], bb[i]) ? l[i] : num(ctx, path, bb[i], l[i], r[i]));
      return out;
    }
    if (/hist/.test(leaf)) { // past games: theirs, plus the ones only this device has
      var left = {}, ref = Array.isArray(b) ? b : ctx.mode === 'max' ? r : [];
      ref.forEach(function (x) { var s = stable(x); left[s] = (left[s] || 0) + 1; });
      var mine = l.filter(function (x) { var s = stable(x); if (left[s] > 0) { left[s]--; return false; } return true; });
      var all = r.concat(mine), at = function (x) { return x && (typeof x.d === 'number' ? x.d : dayNo(x.d)); };
      if (all.every(function (x) { return at(x) != null; })) all = all.map(function (x, i) { return [x, i]; }).sort(function (p, q) { return at(p[0]) - at(q[0]) || p[1] - q[1]; }).map(function (p) { return p[0]; });
      return all.slice(-Math.max(l.length, r.length, 300));
    }
    if (l.concat(r).every(function (x) { return !x || typeof x !== 'object'; }) && l.length <= 5000 && r.length <= 5000) {
      if (leaf === 'recent') return ctx.pick(l, r).concat(ctx.pick(r, l)).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 8);
      var gone = Array.isArray(b) ? b.filter(function (x) { return l.indexOf(x) < 0 || r.indexOf(x) < 0; }) : [];
      return r.concat(l).filter(function (x, i, a) { return a.indexOf(x) === i && gone.indexOf(x) < 0; });
    }
    return ctx.pick(l, r);
  }
  function deep(ctx, path, b, l, r) {
    // equal on both sides is not always "nothing to do": two devices that each won one more game must count two
    if (same(l, r) && typeof l !== 'number' && !(l && typeof l === 'object')) return l;
    if (b !== undefined && same(l, b)) return r;
    if (b !== undefined && same(r, b)) return l;
    if (l === undefined || l === null) return r;
    if (r === undefined || r === null) return l;
    var leaf = path[path.length - 1];
    if (path.length && WHOLE[path[0]] || (leaf === 'q' && ctx.key === 'cyrustech.tinytarmac.profile.v1')) return ctx.pick(l, r);
    if (leaf === 'bestWord' && l.p !== r.p) return (l.p || 0) > (r.p || 0) ? l : r;
    if (Array.isArray(l) && Array.isArray(r)) return list(ctx, path, b, l, r);
    if (isO(l) && isO(r)) {
      if (path.length && has(l, 'id') && has(r, 'id') && l.id !== r.id) return ctx.pick(l, r); // e.g. this week's goals against last week's
      var o = {}, bo = isO(b) ? b : {};
      Object.keys(r).concat(Object.keys(l)).forEach(function (k) {
        if (k === '__proto__' || has(o, k)) return;
        var v = deep(ctx, path.concat(k), has(bo, k) ? bo[k] : undefined, has(l, k) ? l[k] : undefined, has(r, k) ? r[k] : undefined);
        if (v !== undefined) o[k] = v;
      });
      [['lastDaily', 'streak'], ['last', 'streak'], ['dDate', 'dStreak']].forEach(function (p) { // daily streak: belongs with its last day
        var dl = dayNo(l[p[0]]), dr = dayNo(r[p[0]]), sl = +l[p[1]] || 0, sr = +r[p[1]] || 0;
        if (!has(o, p[0]) || !has(o, p[1]) || (dl == null && dr == null)) return;
        if (dl == null || dr == null) { o[p[0]] = dl == null ? r[p[0]] : l[p[0]]; o[p[1]] = dl == null ? sr : sl; return; }
        o[p[0]] = dl > dr ? l[p[0]] : r[p[0]];
        o[p[1]] = dl === dr ? Math.max(sl, sr) : dl > dr ? (dl - dr === 1 ? Math.max(sl, sr + 1) : sl) : (dr - dl === 1 ? Math.max(sr, sl + 1) : sr);
      });
      if (typeof o.bestStreak === 'number' && typeof o.streak === 'number' && has(o, 'lastDaily')) o.bestStreak = Math.max(o.bestStreak, o.streak);
      return o;
    }
    if (typeof l === 'number' && typeof r === 'number') return num(ctx, path, typeof b === 'number' ? b : undefined, l, r);
    if (typeof l === 'boolean' && typeof r === 'boolean' && path.length > 1) return l || r;
    if (typeof l === 'string' && typeof r === 'string') {
      if (/^(longest)$/.test(leaf)) return l.length > r.length ? l : r;
      var a = dayNo(l), z = dayNo(r);
      if (a != null && z != null) return (/^(ach|badges|stk|les|evb|kept)$/.test(path[path.length - 2] || '') ? a <= z : a >= z) ? l : r;
    }
    return ctx.pick(l, r);
  }
  // Toybox Defence gained chapters on 2026-12-24 and its 16 maps moved. A copy from before that is renumbered first, as the game itself does.
  var MOVED = [0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 17, 19];
  function renew(key, o) {
    if (key !== 'cyrustech.toybox.profile.v1' || !isO(o) || o.ch) return o;
    var n = Object.assign({}, o, { ch: 2, scn: Object.assign({}, o.scn) }), won = {};
    ['lv', 'ez', 'hard', 'endl'].forEach(function (f) { var m = {}; for (var i in o[f] || {}) if (MOVED[i] != null) { m[MOVED[i]] = o[f][i]; if (f !== 'endl' && o[f][i]) won[MOVED[i]] = 1; } n[f] = m; });
    for (var w in won) { n.scn['s' + Math.floor(w / 5)] = 1; if (w % 5 === 4) n.scn['e' + Math.floor(w / 5)] = 1; } // chapters already played: no need to show their opening again
    return n;
  }
  // Turbo Showdown: spanners buy upgrades. Count what was earned, so two devices buying the same upgrade are charged once.
  var STEP = [8, 16, 28, 42, 60];
  function wallet(b, l, r, o, mode) {
    var spent = function (p) { return (p && Array.isArray(p.up) ? p.up : []).reduce(function (a, v) { for (var i = 0; i < v; i++) a += STEP[i] || 0; return a; }, 0); };
    var worth = function (p) { return p ? (+p.sp || 0) + spent(p) : 0; };
    o.sp = Math.max(0, (b ? worth(l) + worth(r) - worth(b) : mode === 'max' ? Math.max(worth(l), worth(r)) : worth(l) + worth(r)) - spent(o));
  }
  /* One saved item, in shared form (string, or null when it is not there).
     b = as last shared, l = this device, r = the other side. tl/tr = when each last changed. mode 'max' = the two overlap. */
  function merge3(key, b, l, r, tl, tr, mode) {
    if (r === b || (l === r && (b == null || ATOMIC.test(key)))) return l; // identical at first contact = a copy
    if (l === b) return r;
    if (l == null) return r;
    if (r == null) return l;
    var pick = function (x, y) { return (tl || 0) > (tr || 0) ? x : y; };
    var pl = parse(l), pr = parse(r), pb = b == null ? undefined : parse(b);
    if (key === 'cyrustech.crossword.save.v1' && pl && pr && pl.all && pr.all) { // several unfinished puzzles in one item
      var all = {}, ba = pb && pb.all || {}, A = pl.all, R = pr.all;
      Object.keys(R).concat(Object.keys(A)).forEach(function (k) { if (has(all, k)) return; var v = same(A[k], ba[k]) ? R[k] : same(R[k], ba[k]) ? A[k] : A[k] && R[k] ? pick(A[k], R[k]) : A[k] || R[k]; if (v) all[k] = v; });
      var last = pick(pl.last, pr.last); return JSON.stringify({ last: all[last] ? last : Object.keys(all)[0] || null, all: all });
    }
    if (ATOMIC.test(key) || pl === undefined || pr === undefined) return pick(l, r);
    pl = renew(key, pl); pr = renew(key, pr); if (pb !== undefined) pb = renew(key, pb);
    var out = deep({ key: key, pick: pick, mode: mode }, [], pb, pl, pr);
    if (key === 'cyrustech.tinytarmac.profile.v1' && isO(out)) wallet(pb, pl, pr, out, mode);
    return stable(out);
  }
  // Shared form back to what the game stores: this device's own fields are kept.
  function restore(key, val, cur) {
    if (val == null || ATOMIC.test(key)) return val;
    var o = parse(val), c = cur == null ? null : parse(cur);
    if (isO(o) && isO(c)) for (var k in c) if (LOCAL[k]) o[k] = c[k];
    return isO(o) ? JSON.stringify(o) : val;
  }
  var CORE = { merge3: merge3, canon: canon, restore: restore, stable: stable };
  if (typeof module !== 'undefined' && module.exports) { module.exports = CORE; return; }

  /* ---------------- this device ---------------- */
  var LS = root.localStorage, setRaw = Storage.prototype.setItem, delRaw = Storage.prototype.removeItem;
  var ours = function (k) { return (k.indexOf('cyrustech') === 0 || k.indexOf('ct-') === 0) && k !== 'cyrustech.prefs.v1'; };
  var slug = (root.location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  // A page this list does not know is still treated as a game, so nothing is changed under it while it runs.
  var me = has(GAMES, slug) ? slug : '', SHARED = /^cyrustech\.(hub|home|season)\.v1$/;
  function gameOf(k) { for (var s in GAMES) if (GAMES[s].some(function (p) { return p.slice(-1) === '*' ? k.indexOf(p.slice(0, -1)) === 0 : k === p; })) return s; return ''; }
  function getSt() { var s = parse(LS.getItem(SK) || 'null'); return isO(s) ? s : null; }
  function putSt(s) { setRaw.call(LS, SK, JSON.stringify(s)); }
  var times = {}, tDirty = false;
  function flushT() { if (!tDirty) return; tDirty = false; var t = parse(LS.getItem(TK) || '{}') || {}; for (var k in times) t[k] = Math.max(t[k] || 0, times[k]); times = {}; try { setRaw.call(LS, TK, JSON.stringify(t)); } catch (e) {} }
  function snapshot() { var o = {}; for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (ours(k)) o[k] = canon(k, LS.getItem(k)); } return o; }
  var get = function (o, k) { return has(o, k) ? o[k] : null; };
  function put(o, k, v) { if (v == null) delete o[k]; else o[k] = v; }
  var keysOf = function () { var s = {}; for (var i = 0; i < arguments.length; i++) for (var k in arguments[i]) s[k] = 1; return Object.keys(s); };

  // Put waiting news in place for the items that pass the test. Never called for a game that is open.
  function apply(st, ok) {
    var ks = Object.keys(st.inbox).filter(ok); if (!ks.length) return false;
    var tt = parse(LS.getItem(TK) || '{}') || {}, changed = false;
    ks.forEach(function (k) {
      var raw = LS.getItem(k), l = canon(k, raw), m = merge3(k, get(st.base, k), l, st.inbox[k], tt[k], st.t[k], st.mode);
      if (m !== l) { changed = true; if (m == null) delRaw.call(LS, k); else setRaw.call(LS, k, restore(k, m, raw)); }
      put(st.base, k, st.inbox[k]); delete st.inbox[k];
      st.pend.forEach(function (p) { if (has(p.k, k)) p.k[k].ap = 1; });
    });
    putSt(st); return changed;
  }
  // A share that reached the store: move "base" up to what was sent.
  function settle(st, p) {
    for (var k in p.k) {
      var e = p.k[k]; put(st.base, k, e.ap ? e.x : e.l); st.t[k] = e.t;
      if (e.m === (e.ap ? e.x : e.l)) delete st.inbox[k]; else st.inbox[k] = e.m;
    }
    st.pend = []; st.ids = p.ids;
  }

  var st0 = getSt(), live = !!(st0 && st0.on);
  if (live && slug) try { apply(st0, function (k) { var g = gameOf(k); return g === me || !g; }); } catch (e) {}

  var supported = !!(API && API.indexOf('http') === 0 && root.crypto && crypto.subtle && root.CompressionStream && root.DecompressionStream && navigator.locks && root.fetch);

  // remember when each item really changed, so the newer unfinished game wins
  if (supported) {
    Storage.prototype.setItem = function (k, v) {
      if (live && this === LS && ours(String(k)) && LS.getItem(k) !== String(v)) { times[k] = Date.now(); tDirty = true; }
      return setRaw.apply(this, arguments);
    };
    Storage.prototype.removeItem = function (k) { if (live && this === LS && ours(String(k)) && LS.getItem(k) != null) { times[k] = Date.now(); tDirty = true; } return delRaw.apply(this, arguments); };
    setInterval(flushT, 5000);
  }

  /* ---------------- scrambling ---------------- */
  var AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', enc = new TextEncoder(), hex = function (u) { return Array.from(u, function (b) { return (b + 256).toString(16).slice(1); }).join(''); };
  function b64(u) { var s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function newCode() { return Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return AB[b & 31]; }).join(''); }
  function tidy(s) { return String(s).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); }
  function validCode(s) { s = tidy(s); return s.length === 12 && Array.from(s).every(function (c) { return AB.indexOf(c) >= 0; }); }
  async function derive(code) {
    var k = await crypto.subtle.importKey('raw', enc.encode(tidy(code)), 'PBKDF2', false, ['deriveBits']);
    var u = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('cyrustech-games-sync-v1'), iterations: 300000 }, k, 384));
    return { id: hex(u.subarray(0, 16)), key: b64(u.subarray(16)) };
  }
  var aes = function (st, use) { return crypto.subtle.importKey('raw', unb64(st.key), 'AES-GCM', false, [use]); };
  async function pack(st, o) {
    var z = new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    var iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, await aes(st, 'encrypt'), z)), u = new Uint8Array(12 + c.length);
    u.set(iv); u.set(c, 12); return b64(u);
  }
  async function unpack(st, s) {
    var u = unb64(s), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, await aes(st, 'decrypt'), u.subarray(12));
    return JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }
  async function call(m) {
    var body = JSON.stringify(m), r, j;
    try { r = await fetch(API, { method: 'POST', body: body, keepalive: body.length < 60000, credentials: 'omit', referrerPolicy: 'no-referrer' }); j = await r.json(); }
    catch (e) { throw { err: 'offline' }; }
    if (r.ok) return j;
    throw { err: (j && j.err) || 'busy', status: r.status };
  }

  /* ---------------- sharing ---------------- */
  // Works out what both sides together look like now. rem = {k:{key:[value,time]}, ids} from the store, or null = nothing newer there.
  function combine(st, rem) {
    flushT();
    var L = snapshot(), tt = parse(LS.getItem(TK) || '{}') || {}, R = {}, k;
    if (rem) for (k in rem.k) { if (ours(k)) { R[k] = rem.k[k][0]; } }
    else { R = Object.assign({}, st.base); for (k in st.inbox) put(R, k, st.inbox[k]); }
    var out = {}, need = false, info = {};
    keysOf(st.base, L, R, st.inbox).forEach(function (k) {
      var b = get(st.base, k), l = get(L, k), r = get(R, k), tr = rem ? (rem.k[k] || [0, 0])[1] : st.t[k];
      var m = merge3(k, b, l, r, tt[k], tr, st.mode);
      if (m !== r) need = true;
      var t = m === r ? tr || 0 : Math.max(tt[k] || 0, m === l ? 0 : tr || 0) || Date.now();
      if (m != null) out[k] = [m, t];
      // x = what this device holds if waiting news is put in place while a share is on its way
      info[k] = { l: l, m: m, t: t, x: has(st.inbox, k) ? merge3(k, b, l, st.inbox[k], tt[k], st.t[k], st.mode) : l };
    });
    return { need: need, k: out, info: info };
  }
  var said = {}, tell = function (d) { said = d || said; try { root.dispatchEvent(new CustomEvent('ctsync', { detail: said })); } catch (e) {} };

  async function round(quick) {
    var st = getSt(); if (!st || !st.on) return;
    for (var go = 0; go < 6; go++) {
      var rem = null, ver = st.ver;
      if (!quick || go) {
        var g; try { g = await call({ op: 'get', id: st.id, have: st.ver }); } catch (e) { if (e.err === 'none' && st.fresh && !st.ver) g = { same: true }; else throw e; } // a new code has nothing stored yet
        if (!g.same) { rem = await unpack(st, g.data); ver = g.ver; }
        st = getSt(); if (!st || !st.on) return; // re-read: another page may have moved on while we waited
        if (rem) { var hit = st.pend.filter(function (p) { return rem.ids.indexOf(p.id) >= 0; })[0]; if (hit) settle(st, hit); else st.pend = st.pend.filter(function (p) { return p.ver === ver; }); }
      }
      var c = combine(st, rem), ids = (rem ? rem.ids : st.ids) || [];
      if (!c.need) {
        for (var k in c.info) { var e = c.info[k]; put(st.base, k, e.l); st.t[k] = e.t; if (e.m === e.l) delete st.inbox[k]; else st.inbox[k] = e.m; }
        st.ver = ver; st.ids = ids; st.pend = []; st.mode = 'add'; st.at = Date.now(); delete st.err; putSt(st); return;
      }
      if (st.pend.length >= 3 && quick) return; // too many unanswered; wait for a full check
      var p = { id: hex(crypto.getRandomValues(new Uint8Array(6))), ver: ver, k: {} };
      for (var q in c.info) { var i = c.info[q]; if (i.l !== get(st.base, q) || i.m !== i.l || has(st.inbox, q)) p.k[q] = i; }
      p.ids = ids.concat(p.id).slice(-30); st.pend.push(p); putSt(st);
      var data = await pack(st, { v: 1, ids: p.ids, k: c.k });
      try {
        var w = await call({ op: 'put', id: st.id, ver: ver, data: data });
        st = getSt(); if (!st || !st.on) return;
        var mine = st.pend.filter(function (x) { return x.id === p.id; })[0]; if (!mine) return;
        settle(st, mine); st.ver = w.ver; delete st.fresh; st.mode = 'add'; st.at = Date.now(); delete st.err; putSt(st); return;
      } catch (x) {
        st = getSt(); if (!st) return;
        if (x.err !== 'offline') { st.pend = st.pend.filter(function (y) { return y.id !== p.id; }); putSt(st); }
        if (x.err !== 'newer') throw x;
      }
    }
    throw { err: 'busy' };
  }
  async function openGames() { var h = {}; try { (await navigator.locks.query()).held.forEach(function (l) { if (l.name.indexOf('ctgame:') === 0) h[l.name.slice(7)] = 1; }); } catch (e) {} return h; }
  async function land() { // front page and settings: safe to put news in place, except for a game open in another tab
    if (slug) return false;
    var open = await openGames(), st = getSt();
    return !!(st && st.on && apply(st, function (k) { return !open[gameOf(k)]; }));
  }
  var busy = null;
  function sync(quick) {
    if (!supported || !live) return Promise.resolve();
    if (busy) return busy;
    return busy = navigator.locks.request('ctsync', async function () {
      var bad = null, changed = false;
      try { tell({ state: 'busy' }); await round(quick); changed = await land(); }
      catch (e) {
        bad = (e && e.err) || 'device'; var st = getSt();
        if (st) { st.err = bad; if (bad === 'none') { st.on = false; live = false; } try { putSt(st); } catch (x) {} }
      }
      tell({ state: bad || 'ok', changed: changed });
    }).finally(function () { busy = null; });
  }

  /* ---------------- turning it on and off ---------------- */
  function blank(code, d) { return { v: 1, on: true, code: code, id: d.id, key: d.key, ver: 0, at: 0, base: {}, inbox: {}, t: {}, ids: [], pend: [], mode: 'add' }; }
  function xpBy(o) { var r = {}; Object.keys(o).forEach(function (k) { var p = o[k] == null ? null : parse(o[k]), g = gameOf(k); if (g && isO(p) && typeof p.xp === 'number') r[g] = Math.max(r[g] || 0, p.xp); }); return r; }
  var sum = function (o) { return Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0); };
  async function finish() { live = true; await sync(); var st = getSt(); if (!st || !st.at || st.err) throw { err: (st && st.err) || 'busy' }; }
  var CTSync = {
    supported: supported, available: !!(API && API.indexOf('http') === 0), validCode: validCode, sync: sync,
    get: function () { var s = getSt(); return s ? { on: !!s.on, code: s.code, at: s.at, err: s.err, waiting: Object.keys(s.inbox).length } : { on: false }; },
    pretty: function (c) { return tidy(c).replace(/(.{4})(?=.)/g, '$1-'); },
    // first device: makes a code and stores what is here
    start: async function () { var code = newCode(), old = getSt(), st; st = blank(code, await derive(code)); st.fresh = 1; putSt(st); try { await finish(); } catch (e) { live = false; if (old) putSt(old); else delRaw.call(LS, SK); throw e; } return code; },
    // another device: look first. Says whether both sides already have XP in the same game.
    look: async function (code) {
      code = tidy(code); var d = await derive(code), old = getSt(), st = blank(code, d);
      if (old && old.id === d.id) return { code: code, again: true };
      var g = await call({ op: 'get', id: d.id }), rem = await unpack(st, g.data), o = {}; for (var k in rem.k) o[k] = rem.k[k][0];
      var here = xpBy(snapshot()), there = xpBy(o), both = Object.keys(here).some(function (s) { return here[s] > 0 && there[s] > 0; });
      return { code: code, d: d, both: both, here: sum(here), there: sum(there), before: !!old };
    },
    // mode 'add' = played apart, 'max' = the two are copies of each other
    join: async function (f, mode) {
      var old = getSt();
      if (f.again) { old.on = true; delete old.err; putSt(old); live = true; await finish(); return; }
      var st = blank(f.code, f.d); st.mode = mode === 'max' ? 'max' : 'add'; putSt(st);
      try { await finish(); } catch (e) { live = false; var now = getSt(); if (now && now.pend.length && e.err === 'offline') { live = true; return; } if (old) putSt(old); else delRaw.call(LS, SK); throw e; }
    },
    stop: function () { var s = getSt(); if (s) { s.on = false; putSt(s); } live = false; tell({ state: 'off' }); }, // keeps "base", so turning it back on never counts anything twice
    erase: async function () { var s = getSt(); if (s) { await call({ op: 'del', id: s.id }); CTSync.stop(); s = getSt(); s.err = 'none'; s.id = ''; putSt(s); } }
  };
  root.CTSync = CTSync;

  /* ---------------- when it runs ---------------- */
  if (!supported) return;
  var held = false;
  function hold() { if (!slug || !live || held) return; held = true; try { navigator.locks.request('ctgame:' + me, { mode: 'shared' }, function () { return new Promise(function () {}); }); } catch (e) {} }
  hold();
  root.addEventListener('storage', function (e) { if (e.key === SK) { var s = getSt(); live = !!(s && s.on); hold(); if (!slug) tell({ state: live ? 'ok' : 'off' }); } });
  var born = Date.now(), lastGo = 0;
  // In a game: news for this very game is shown at once if the player is still on its menu.
  function freshen() {
    var st = getSt(), g = root.CTGame; if (!slug || !st || !st.on || !g || typeof g.inMenu !== 'function') return;
    if (!Object.keys(st.inbox).some(function (k) { return gameOf(k) === me && !SHARED.test(k); })) return;
    try { if (!g.inMenu() || document.querySelector('dialog[open]')) return; if (Date.now() - (+sessionStorage.getItem('ctsync.r') || 0) < 20000) return; sessionStorage.setItem('ctsync.r', Date.now()); } catch (e) { return; }
    root.location.reload();
  }
  function go(min) { if (!live || Date.now() - lastGo < min) return; lastGo = Date.now(); sync().then(function () { if (Date.now() - born < 8000 || justBack) freshen(); justBack = false; }); }
  var justBack = false;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(go, slug ? 600 : 0, 0); }); else setTimeout(go, 0, 0);
  root.addEventListener('pageshow', function (e) { if (e.persisted && live) { if (slug) root.location.reload(); else go(0); } });
  root.addEventListener('online', function () { go(0); });
  document.addEventListener('visibilitychange', function () {
    flushT(); if (!live) return;
    if (document.hidden) sync(true); else { justBack = true; go(5000); }
  });
  root.addEventListener('pagehide', flushT);
  setInterval(function () { if (!document.hidden) go(170000); }, 60000);
})(typeof window !== 'undefined' ? window : globalThis);
