/* Arabia Hop: Street Dash — non-musical sound effects only (no music/melodies) */
(function () {
  'use strict';
  var KEY = 'arabiahop.mute';
  var ctx = null, master = null, noiseBuf = null, muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}

  function unlock() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      var comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function ready() { return ctx && !muted && ctx.state === 'running'; }

  function env(vol, t, attack, dur) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    return g;
  }
  function pop(f0, f1, vol, dur, delay) {
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur * 0.85);
    o.connect(env(vol, t, 0.006, dur));
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(kind, f0, f1, q, vol, dur, delay) {
    var t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; f.type = kind; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    s.connect(f); f.connect(env(vol, t, 0.006, dur));
    s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }

  var SFX = {
    hop: function () { var k = 0.94 + Math.random() * 0.12; pop(260 * k, 520 * k, 0.28, 0.09); noise('bandpass', 900, 1500, 1.5, 0.14, 0.06); },
    bump: function () { pop(160, 75, 0.3, 0.1); noise('lowpass', 500, 180, 1, 0.2, 0.08); },
    coin: function () { noise('bandpass', 2200, 2900, 2, 0.24, 0.05); pop(440, 740, 0.2, 0.08, 0.02); },
    star: function () { [0, 0.08, 0.16].forEach(function (d) { noise('bandpass', 2000, 3200, 1.8, 0.26, 0.07, d); }); },
    combo: function () { noise('bandpass', 1400, 2800, 1.5, 0.28, 0.12); pop(340, 620, 0.22, 0.1, 0.03); },
    horn: function (v) { v = v || 0.16; noise('bandpass', 880, 820, 5, v, 0.12, 0); noise('bandpass', 880, 820, 5, v, 0.14, 0.15); },
    bell: function () { noise('bandpass', 1700, 1300, 3.5, 0.22, 0.1); noise('bandpass', 1500, 1100, 3.5, 0.2, 0.1, 0.16); },
    train: function () { noise('bandpass', 380, 170, 0.7, 0.4, 1.0); for (var i = 0; i < 6; i++) noise('lowpass', 260, 90, 1, 0.42, 0.09, i * 0.14); },
    splash: function () { noise('bandpass', 1500, 320, 0.8, 0.55, 0.45); noise('highpass', 3200, 2200, 0.5, 0.12, 0.35, 0.05); },
    hit: function () { noise('lowpass', 1100, 160, 1, 0.5, 0.2); pop(180, 55, 0.42, 0.22); },
    over: function () { noise('lowpass', 700, 160, 1, 0.34, 0.3); pop(170, 60, 0.26, 0.24); },
    best: function () { [0, 0.1, 0.2, 0.32].forEach(function (d, i) { noise('bandpass', 1300 + i * 200, 900, 1.4, 0.32, 0.09, d); }); },
    unlock: function () { [0, 0.09, 0.18].forEach(function (d, i) { noise('bandpass', 1600 + i * 260, 1000, 1.6, 0.28, 0.08, d); }); },
    revive: function () { noise('bandpass', 500, 2200, 1.4, 0.3, 0.32); pop(240, 620, 0.22, 0.22); },
    tap: function () { noise('bandpass', 1600, 900, 2.2, 0.2, 0.035); }
  };

  window.AudioFX = {
    unlock: unlock,
    play: function (name, arg) { if (ready() && SFX[name]) SFX[name](arg); },
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
      if (master) master.gain.value = muted ? 0 : 0.55;
    },
    suspend: function () { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume: function () { if (ctx && ctx.state === 'suspended') ctx.resume(); }
  };
})();
