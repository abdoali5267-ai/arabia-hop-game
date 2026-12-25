/* =====================================================================
 * Arabia Hop: Street Dash — audio.js
 * 100% synthesised sound effects (Web Audio API). No audio files.
 * ===================================================================== */
(function () {
  'use strict';
  var KEY = 'arabiahop.mute';
  var ctx = null, master = null, noiseBuf = null, muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }

  /* Browsers only allow audio after a user gesture, so this is called on tap */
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
  function tone(type, f0, f1, vol, dur, delay, attack) {
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.85);
    o.connect(env(vol, t, attack || 0.006, dur));
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(kind, f0, f1, q, vol, dur, delay) {
    var t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; f.type = kind; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(env(vol, t, 0.006, dur));
    s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }

  var SFX = {
    hop: function () { var k = 0.94 + Math.random() * 0.12; tone('sine', 300 * k, 640 * k, 0.32, 0.11); tone('triangle', 620 * k, 900 * k, 0.07, 0.06, 0.03); },
    bump: function () { tone('sine', 170, 90, 0.3, 0.1); },
    coin: function () { tone('triangle', 988, 988, 0.24, 0.09); tone('triangle', 1319, 1319, 0.26, 0.28, 0.07); tone('sine', 2637, 2637, 0.06, 0.24, 0.07); },
    star: function () { [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone('triangle', f, f, 0.2, 0.22, i * 0.055); }); },
    combo: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone('sine', f, f, 0.2, 0.16, i * 0.05); }); },
    horn: function (v) { // playful two-note cartoon horn
      v = v || 0.12;
      [[0, 0.11], [0.15, 0.2]].forEach(function (p) { tone('square', 392, 380, v * 0.55, p[1], p[0], 0.012); tone('square', 494, 480, v * 0.45, p[1], p[0], 0.012); });
    },
    bell: function () { tone('sine', 1245, 1240, 0.16, 0.26); tone('sine', 2490, 2480, 0.05, 0.16); tone('sine', 1047, 1040, 0.14, 0.26, 0.2); },
    train: function () { noise('bandpass', 380, 170, 0.7, 0.4, 1.0); for (var i = 0; i < 6; i++) noise('lowpass', 260, 90, 1, 0.42, 0.09, i * 0.14); },
    splash: function () { noise('bandpass', 1500, 320, 0.8, 0.55, 0.45); noise('highpass', 3200, 2200, 0.5, 0.12, 0.35, 0.05); [0.16, 0.27, 0.36].forEach(function (d, i) { tone('sine', 420 + i * 120, 820 + i * 150, 0.13, 0.09, d); }); },
    hit: function () { noise('lowpass', 1100, 160, 1, 0.5, 0.18); tone('sine', 190, 60, 0.45, 0.24); [0, 1, 2].forEach(function (i) { tone('triangle', 720 - i * 130, 560 - i * 130, 0.12, 0.13, 0.18 + i * 0.12); }); },
    over: function () { [523, 440, 370, 294].forEach(function (f, i) { tone('triangle', f, f * 0.97, 0.18, 0.24, i * 0.14); }); },
    best: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone('triangle', f, f, 0.2, 0.24, i * 0.1); }); },
    unlock: function () { [392, 523, 659, 784, 1047].forEach(function (f, i) { tone('triangle', f, f, 0.2, 0.3, i * 0.07); }); },
    revive: function () { tone('sine', 300, 1200, 0.2, 0.45); tone('triangle', 600, 1600, 0.1, 0.4, 0.08); },
    tap: function () { tone('triangle', 620, 420, 0.2, 0.06); }
  };

  window.AudioFX = {
    unlock: unlock,
    play: function (name, arg) { if (ready() && SFX[name]) SFX[name](arg); },
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* storage unavailable */ }
      if (master) master.gain.value = muted ? 0 : 0.55;
    },
    suspend: function () { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume: function () { if (ctx && ctx.state === 'suspended') ctx.resume(); }
  };
})();
