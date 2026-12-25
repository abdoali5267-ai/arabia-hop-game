/* Arabia Hop: Street Dash — ad-free offline kids edition (no ad SDK, no tracking) */
(function () {
  'use strict';
  var REASONS = ['revive', 'double', 'unlock'];
  var busy = false;
  window.AdManager = {
    config: { testing: false, childDirected: true },
    init: function () { return Promise.resolve(false); },
    showRewarded: function (reason, onReward, onFail) {
      if (busy || REASONS.indexOf(reason) < 0) { if (onFail) onFail(); return; }
      busy = true;
      setTimeout(function () { busy = false; if (onReward) onReward(); }, 250);
    },
    noteRunFinished: function () {},
    canShowInterstitial: function () { return false; },
    showInterstitial: function () { return Promise.resolve(false); },
    isNoAdsPurchased: function () { return true; },
    setNoAdsPurchased: function () {}
  };
})();
