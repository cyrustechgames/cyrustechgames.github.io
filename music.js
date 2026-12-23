/* CyrusTech shared background music. Original, generated live with Web Audio: no files, nothing copyrighted.
   Include once per page:  <script src="../music.js"></script>  (games)  or  <script src="music.js"></script>  (site pages).
   It follows localStorage "cyrustech.prefs.v1": music (bool, default false), mute (bool), musicTrack, musicVolume (0..1, default 0.4).
   Browsers only allow sound after a tap or key press, so music starts on the first interaction.
   API: CTMusic.tracks, CTMusic.sync(), CTMusic.pause(), CTMusic.resume(), CTMusic.preview(track, seconds), CTMusic.stopPreview(), CTMusic.playing() */
(function () {
  if (window.CTMusic) return;
  var KEY = 'cyrustech.prefs.v1';
  var TRACKS = [
    { id: 'piano', name: 'Calm piano' },
    { id: 'lofi', name: 'Soft lo-fi' },
    { id: 'nature', name: 'Nature sounds' },
    { id: 'chimes', name: 'Gentle chimes' },
    { id: 'classical', name: 'Light classical' }
  ];
  function prefs() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function wanted() { var p = prefs(); return !!p.music && !p.mute; }
  function trackId(p) { p = p || prefs(); return TRACKS.some(function (t) { return t.id === p.musicTrack; }) ? p.musicTrack : 'piano'; }
  function volume(p) { p = p || prefs(); var v = typeof p.musicVolume === 'number' ? p.musicVolume : 0.4; return Math.max(0, Math.min(1, v)); }

  var ctx = null, master = null, bus = null, verb = null, timer = null, cur = null, nextT = 0, step = 0;
  var userPaused = false, previewing = false, previewTimer = null, unlocked = false, noiseBuf = null, crackle = null, rain = null;

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

  // iPhone/iPad: let music play even when the ring/silent switch is on (Safari 16.4+), like a music app.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  function init() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); ctx.__ctMusic = true; // hub.js leaves this one alone when it turns the game sounds down
    master = ctx.createGain(); master.gain.value = 0;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
    // Soft reverb from a generated impulse.
    verb = ctx.createConvolver();
    var len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir; var vg = ctx.createGain(); vg.gain.value = 0.45; verb.connect(vg); vg.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var nd = noiseBuf.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
    return true;
  }
  function out(node, wet) { node.connect(bus); if (wet) { var g = ctx.createGain(); g.gain.value = wet; node.connect(g); g.connect(verb); } }

  // Instruments
  function pianoNote(t, f, v, dur) {
    var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5000, f * 6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [[1, 1], [2, 0.35], [3, 0.12], [4.02, 0.05]].forEach(function (h) {
      var o = ctx.createOscillator(), hg = ctx.createGain(); o.type = h[0] === 1 ? 'triangle' : 'sine'; o.frequency.value = f * h[0]; hg.gain.value = h[1];
      o.connect(hg); hg.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    });
    lp.connect(g); out(g, 0.5);
  }
  function epNote(t, f, v, dur) {
    var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [0, 7].forEach(function (cents) { var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = cents; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); });
    var trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 4.5; tg.gain.value = v * 0.25; trem.connect(tg); tg.connect(g.gain); trem.start(t); trem.stop(t + dur);
    lp.connect(g); out(g, 0.35);
  }
  function pad(t, freqs, v, dur) {
    freqs.forEach(function (f) {
      var o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5;
      lp.type = 'lowpass'; lp.frequency.value = 900;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(lp); lp.connect(g); out(g, 0.6); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  function bell(t, f, v) {
    [[1, 1, 3.5], [2.76, 0.3, 1.6], [5.4, 0.12, 0.8]].forEach(function (h) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * h[0];
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * h[1], t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + h[2]);
      o.connect(g); out(g, 0.8); o.start(t); o.stop(t + h[2] + 0.05);
    });
  }
  function pluck(t, f, v) {
    var o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(lp); lp.connect(g); out(g, 0.45); o.start(t); o.stop(t + 1.5);
  }
  function noiseHit(t, v, freq, q, dur) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); out(g, 0); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function kick(t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); out(g, 0); o.start(t); o.stop(t + 0.32);
  }
  function chirp(t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain(), base = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
    o.type = 'sine'; g.gain.setValueAtTime(0, t);
    for (var i = 0; i < n; i++) {
      var s = t + i * 0.11; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.4), s + 0.07);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.015); g.gain.linearRampToValueAtTime(0, s + 0.08);
    }
    o.connect(g); out(g, 0.7); o.start(t); o.stop(t + n * 0.11 + 0.1);
  }
  function loopNoise(gainV, type, freq, q) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; g.gain.value = 0; g.gain.setTargetAtTime(gainV, ctx.currentTime, 1.2);
    s.connect(f); f.connect(g); out(g, 0.2); s.start(); return { src: s, gain: g, filt: f };
  }
  function stopLoop(l) { if (!l) return; try { l.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3); l.src.stop(ctx.currentTime + 1.5); } catch (e) {} }

  // Chord progressions (MIDI root positions)
  var PROG = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]]; // Cmaj7 Am7 Fmaj7 G6
  var PENTA = [72, 74, 76, 79, 81, 84, 86, 88];

  // Each track: beat length (s) and a step(t, n) that schedules one beat.
  var DEF = {
    piano: { beat: 0.6, step: function (t, n) {
      var ch = PROG[Math.floor(n / 8) % 4], i = n % 8;
      if (i === 0) { pianoNote(t, midi(ch[0] - 12), 0.22, 4.5); pianoNote(t, midi(ch[1]), 0.1, 4); }
      var arp = [ch[1], ch[2], ch[3], ch[2] + 12, ch[3], ch[2], ch[1] + 12, ch[3]];
      if (Math.random() < 0.85) pianoNote(t, midi(arp[i]), 0.08 + Math.random() * 0.04, 2.5);
      if (i === 4 && Math.random() < 0.5) pianoNote(t, midi(rnd(PENTA)), 0.07, 3);
    } },
    lofi: { beat: 0.4, start: function () { crackle = loopNoise(0.012, 'highpass', 4000); }, stop: function () { stopLoop(crackle); crackle = null; },
      step: function (t, n) {
        var ch = PROG[Math.floor(n / 16) % 4], i = n % 16, swing = (n % 2) ? 0.06 : 0;
        t += swing;
        if (i === 0 || i === 8) ch.forEach(function (m, k) { epNote(t + k * 0.012, midi(m + (k ? 0 : -12)), 0.07, 3); });
        if (i % 8 === 0 || i === 10) kick(t, 0.32);
        if (i % 8 === 4) noiseHit(t, 0.08, 1800, 0.8, 0.18);
        if (i % 2 === 0) noiseHit(t, 0.02 + Math.random() * 0.01, 8000, 1, 0.05);
        if ((i === 6 || i === 14) && Math.random() < 0.6) epNote(t, midi(rnd(PENTA) - 12), 0.05, 1.2);
      } },
    nature: { beat: 0.5, start: function () {
        rain = [loopNoise(0.09, 'lowpass', 1400, 0.4), loopNoise(0.035, 'bandpass', 5200, 0.6)];
        var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 500; lfo.connect(lg); lg.connect(rain[0].filt.frequency); lfo.start(); rain.push({ src: lfo, gain: lg });
      }, stop: function () { if (rain) { stopLoop(rain[0]); stopLoop(rain[1]); try { rain[2].src.stop(); } catch (e) {} } rain = null; },
      step: function (t, n) {
        if (Math.random() < 0.09) chirp(t + Math.random() * 0.4, 0.035 + Math.random() * 0.03);
        if (Math.random() < 0.25) noiseHit(t + Math.random() * 0.4, 0.04, 3000 + Math.random() * 3000, 4, 0.03);
      } },
    chimes: { beat: 0.7, start: function () { pad(ctx.currentTime + 0.1, [midi(48), midi(55)], 0.02, 14); },
      step: function (t, n) {
        if (Math.random() < 0.55) bell(t + Math.random() * 0.2, midi(rnd(PENTA)), 0.06 + Math.random() * 0.04);
        if (n % 20 === 0) pad(t, [midi(rnd([45, 48, 50, 43])), midi(rnd([55, 57, 52]))], 0.018, 14);
      } },
    classical: { beat: 0.32, step: function (t, n) {
      // I - vi - IV - V in C with an Alberti bass and a gentle melody that walks the scale.
      var P = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]], ch = P[Math.floor(n / 16) % 4], i = n % 16;
      var alb = [ch[0], ch[2], ch[1], ch[2]]; pluck(t, midi(alb[i % 4]), 0.07);
      if (i % 4 === 0) {
        var scale = [72, 74, 76, 77, 79, 81, 83, 84];
        DEF.classical.m = Math.max(0, Math.min(7, (DEF.classical.m || 2) + rnd([-1, -1, 1, 1, 2, -2, 0])));
        var note = scale[DEF.classical.m]; if (i === 0) note = ch[rnd([0, 1, 2])] + 24;
        pluck(t, midi(note), 0.1);
      }
      if (i === 0) pad(t, ch.map(function (m) { return midi(m + 12); }), 0.012, 5.4);
    } }
  };

  function tick() {
    if (!cur) return;
    var d = DEF[cur];
    while (nextT < ctx.currentTime + 0.35) { try { d.step(nextT, step); } catch (e) {} step++; nextT += d.beat; }
  }
  function startTrack(id) {
    if (!init()) return;
    if (cur === id && timer) return;
    stopTrack(true);
    cur = id; step = 0; nextT = ctx.currentTime + 0.15;
    if (DEF[id].start) DEF[id].start();
    timer = setInterval(tick, 90); tick();
    fade(true);
  }
  function stopTrack(quick) {
    if (timer) { clearInterval(timer); timer = null; }
    if (cur && DEF[cur].stop) DEF[cur].stop();
    cur = null;
    if (!quick && master) fade(false);
  }
  function fade(on, vol) {
    if (!ctx) return;
    var v = on ? (vol != null ? vol : volume()) * 0.55 : 0;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(v, ctx.currentTime, on ? 0.6 : 0.25);
  }

  function sync() {
    if (previewing) return;
    var on = wanted() && !userPaused && !document.hidden;
    if (on && unlocked) { init(); kick(); startTrack(trackId()); fade(true); }
    else if (cur) stopTrack(false);
  }
  function kick() { // iOS needs the audio context resumed inside a tap
    if (!ctx) return; if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
    try { var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) {}
  }
  addEventListener('touchend', kick, true); addEventListener('pointerup', kick, true);
  function unlock() {
    if (unlocked) return; unlocked = true;
    if (wanted()) { init(); if (ctx.state === 'suspended') ctx.resume(); }
    sync();
    ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { removeEventListener(e, unlock, true); });
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { addEventListener(e, unlock, true); });
  addEventListener('storage', function (e) { if (e.key === KEY) sync(); });
  document.addEventListener('visibilitychange', sync);

  // Any page that saves a new music choice hears it straight away (one tap, so iOS allows it).
  var lastP = prefs();
  function onPrefsWrite() {
    var p = prefs(), o = lastP; lastP = p;
    var trk = p.musicTrack !== o.musicTrack, on = (p.music && !o.music) || (o.mute && !p.mute && p.music);
    if (trk || on) {
      if (wanted() && !userPaused) { unlocked = true; previewing = false; clearTimeout(previewTimer); if (!init()) return; kick(); startTrack(trackId(p)); fade(true); }
      else if (trk) window.CTMusic.preview(trackId(p), 10);
    } else if (p.musicVolume !== o.musicVolume && cur) fade(true);
  }
  if (!window.__ctPrefHook) {
    window.__ctPrefHook = true;
    try {
      var setI = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        var r = setI.apply(this, arguments);
        if (k === KEY && this === window.localStorage) { try { onPrefsWrite(); } catch (e) {} }
        return r;
      };
    } catch (e) {}
  }

  window.CTMusic = {
    tracks: TRACKS,
    sync: sync,
    pause: function () { userPaused = true; sync(); },
    resume: function () { userPaused = false; sync(); },
    playing: function () { return !!cur; },
    current: function () { return cur; },
    preview: function (id, secs) {
      unlocked = true; if (!init()) return; kick();
      previewing = true; clearTimeout(previewTimer);
      startTrack(id); fade(true, Math.max(volume(), 0.25));
      previewTimer = setTimeout(function () { CTMusic.stopPreview(); }, (secs || 10) * 1000);
    },
    stopPreview: function () { clearTimeout(previewTimer); previewing = false; stopTrack(false); setTimeout(sync, 400); },
    setVolumeLive: function (v) { if (ctx && cur) fade(true, v); }
  };
})();
