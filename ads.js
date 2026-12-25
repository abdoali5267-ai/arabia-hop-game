/* =====================================================================
 * Arabia Hop: Street Dash — ads.js
 * AdManager: one small wrapper around @capacitor-community/admob.
 *
 *  - In a browser no ad network is loaded: rewarded ads become a short
 *    "test ad" card so every reward flow can be tried.
 *  - In the Android app the native plugin is used.
 *
 * BEFORE RELEASE: replace the ids in CONFIG with your own AdMob ids and
 * set testing to false. The ids below are Google's public test ids.
 * ===================================================================== */
(function () {
  'use strict';

  var CONFIG = {
    testing: true,
    rewardedId: 'ca-app-pub-3940256099942544/5224354917',
    interstitialId: 'ca-app-pub-3940256099942544/1033173712',
    childDirected: true,          // cartoon game: ask only for child-safe ads
    interstitialEveryRuns: 3,     // at most once every 3 finished runs ...
    interstitialMinGapMs: 75000   // ... and at least 75 seconds apart
  };
  var REASONS = ['revive', 'double', 'unlock'];
  var NO_ADS_KEY = 'arabiahop.noads';

  var plugin = null, initDone = null, busy = false;
  var runsSinceAd = 0, lastAdAt = Date.now(); // counting from launch: never an ad on app start

  function native() {
    var C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    return (C.Plugins && C.Plugins.AdMob) || null;
  }

  function init() {
    if (initDone) return initDone;
    plugin = native();
    if (!plugin) { initDone = Promise.resolve(false); return initDone; }
    initDone = plugin.initialize({
      initializeForTesting: CONFIG.testing,
      tagForChildDirectedTreatment: CONFIG.childDirected,
      maxAdContentRating: 'General'
    }).then(function () {
      return plugin.requestConsentInfo({ tagForUnderAgeOfConsent: CONFIG.childDirected });
    }).then(function (info) {
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') return plugin.showConsentForm();
      return info;
    }).then(function (info) {
      return !info || info.canRequestAds !== false;
    }).catch(function () { return false; });
    return initDone;
  }

  function on(event, fn) { return Promise.resolve(plugin.addListener(event, fn)); }
  function off(handles) { handles.forEach(function (h) { if (h && h.remove) h.remove(); }); }

  /* Resolves true only when the viewer really earned the reward */
  function nativeRewarded() {
    return new Promise(function (resolve) {
      var earned = false, closed = false, handles = [];
      function finish() { if (closed) return; closed = true; off(handles); resolve(earned); }
      Promise.all([
        on('onRewardedVideoAdReward', function () { earned = true; }),
        on('onRewardedVideoAdDismissed', function () { setTimeout(finish, 150); }),
        on('onRewardedVideoAdFailedToLoad', finish),
        on('onRewardedVideoAdFailedToShow', finish)
      ]).then(function (h) {
        handles = h;
        return plugin.prepareRewardVideoAd({ adId: CONFIG.rewardedId, isTesting: CONFIG.testing });
      }).then(function () {
        return plugin.showRewardVideoAd();
      }).then(function (reward) { if (reward) earned = true; }).catch(finish);
    });
  }

  function nativeInterstitial() {
    return new Promise(function (resolve) {
      var closed = false, handles = [];
      function finish(shown) { if (closed) return; closed = true; off(handles); resolve(shown === true); }
      Promise.all([
        on('interstitialAdDismissed', function () { finish(true); }),
        on('interstitialAdFailedToLoad', function () { finish(false); }),
        on('interstitialAdFailedToShow', function () { finish(false); })
      ]).then(function (h) {
        handles = h;
        return plugin.prepareInterstitial({ adId: CONFIG.interstitialId, isTesting: CONFIG.testing });
      }).then(function () { return plugin.showInterstitial(); }).catch(function () { finish(false); });
    });
  }

  /* Browser stand-in so reward flows are testable without an ad network */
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
    config: CONFIG,
    init: init,

    /* Opt-in only. reason: 'revive' | 'double' | 'unlock' */
    showRewarded: function (reason, onReward, onFail) {
      if (busy || REASONS.indexOf(reason) < 0) return;
      busy = true;
      AudioFX.suspend();
      init().then(function (ok) {
        if (!plugin) return browserRewarded();
        return ok ? nativeRewarded() : false;
      }).catch(function () { return false; }).then(function (earned) {
        busy = false;
        AudioFX.resume();
        if (earned) { lastAdAt = Date.now(); if (onReward) onReward(); }
        else if (onFail) onFail();
      });
    },

    /* Call once per finished run */
    noteRunFinished: function () { runsSinceAd++; },

    canShowInterstitial: function () {
      return !busy && !this.isNoAdsPurchased() &&
        runsSinceAd >= CONFIG.interstitialEveryRuns &&
        Date.now() - lastAdAt >= CONFIG.interstitialMinGapMs;
    },

    /* Only called from the Game Over screen. Always resolves. */
    showInterstitial: function () {
      if (!this.canShowInterstitial()) return Promise.resolve(false);
      runsSinceAd = 0; lastAdAt = Date.now();
      return init().then(function (ok) {
        if (!plugin || !ok) return false;
        busy = true; AudioFX.suspend();
        return nativeInterstitial().then(function (shown) { busy = false; lastAdAt = Date.now(); AudioFX.resume(); return shown; });
      });
    },

    /* In-app-purchase hook: call setNoAdsPurchased(true) from your billing
     * code after the store has verified the "no ads" purchase. */
    isNoAdsPurchased: function () { try { return localStorage.getItem(NO_ADS_KEY) === '1'; } catch (e) { return false; } },
    setNoAdsPurchased: function (v) { try { localStorage.setItem(NO_ADS_KEY, v ? '1' : '0'); } catch (e) { /* storage unavailable */ } }
  };
})();
