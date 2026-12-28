/* Arabia Hop: Street Dash — Native AdMob Rewarded Bridge (Banner + Rewarded ONLY, Family-Safe) */
(function () {
  'use strict';
  var REASONS = ['revive', 'double', 'unlock'];
  var busy = false;
  var seq = 0;
  var pending = {};

  function hasNative() {
    return !!(window.AndroidAds && typeof window.AndroidAds.isNative === 'function' && window.AndroidAds.isNative());
  }

  window.__onNativeReward = function (cbId, earned) {
    var fn = pending[cbId];
    if (!fn) return;
    delete pending[cbId];
    fn(!!earned);
  };

  function nativeRewarded() {
    return new Promise(function (resolve) {
      var id = 'ah_' + (++seq);
      var timer = setTimeout(function () {
        if (pending[id]) { delete pending[id]; resolve(false); }
      }, 45000);
      pending[id] = function (earned) {
        clearTimeout(timer);
        resolve(!!earned);
      };
      try {
        window.AndroidAds.showRewarded(id);
      } catch (e) {
        clearTimeout(timer);
        delete pending[id];
        resolve(false);
      }
    });
  }

  function browserRewarded() {
    return new Promise(function (resolve) {
      var box = document.getElementById('ad-sim'), bar = document.getElementById('ad-sim-bar'), skip = document.getElementById('ad-sim-skip');
      if (!box) { resolve(true); return; }
      box.hidden = false; bar.style.transition = 'none'; bar.style.width = '0%';
      void bar.offsetWidth;
      bar.style.transition = 'width 2s linear'; bar.style.width = '100%';
      var timer = setTimeout(function () { end(true); }, 2050);
      function end(ok) { clearTimeout(timer); skip.onclick = null; box.hidden = true; resolve(ok); }
      skip.onclick = function () { end(false); };
    });
  }

  window.AdManager = {
    config: { testing: false, childDirected: true },
    init: function () { return Promise.resolve(hasNative()); },
    setAudience: function () {},
    showRewarded: function (reason, onReward, onFail) {
      if (busy || REASONS.indexOf(reason) < 0) return;
      busy = true;
      if (window.AudioFX && AudioFX.suspend) AudioFX.suspend();
      var p = hasNative() ? nativeRewarded() : browserRewarded();
      p.catch(function () { return false; }).then(function (earned) {
        busy = false;
        if (window.AudioFX && AudioFX.resume) AudioFX.resume();
        if (earned) { if (onReward) onReward(); }
        else if (onFail) onFail();
      });
    },
    noteRunFinished: function () {},
    canShowInterstitial: function () { return false; },
    showInterstitial: function () { return Promise.resolve(false); },
    isNoAdsPurchased: function () { return true; },
    setNoAdsPurchased: function () {}
  };
})();
