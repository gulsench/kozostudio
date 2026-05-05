/**
 * Hero background: looping Mux HLS stream — prefers highest rendition when possible.
 * hls.js: disables ABR and locks to the top level after manifest parse.
 * Falls back to native HLS only when MSE / hls.js is unavailable (e.g. some iOS).
 */
(function () {
  var HLS_SRC =
    "https://stream.mux.com/Aa02T7oM1wH5Mk5EEVDYhbZ1ChcdhRsS2m1NYyx4Ua1g.m3u8";

  var HLS_CDNS = [
    "https://cdn.jsdelivr.net/npm/hls.js@1.5.7/dist/hls.min.js",
    "https://unpkg.com/hls.js@1.5.7/dist/hls.min.js",
  ];

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.onload = function () {
        resolve();
      };
      s.onerror = function () {
        reject(new Error("load failed: " + src));
      };
      document.head.appendChild(s);
    });
  }

  function ensureHls() {
    if (typeof window.Hls !== "undefined") {
      return Promise.resolve();
    }
    var i = 0;
    function tryNext() {
      if (i >= HLS_CDNS.length) {
        return Promise.reject(new Error("hls.js could not be loaded"));
      }
      var url = HLS_CDNS[i++];
      return loadScript(url).catch(tryNext);
    }
    return tryNext();
  }

  /** Prefer width×height, then bitrate (hls.js level list). */
  function pickHighestLevelIndex(hls) {
    var levels = hls.levels;
    if (!levels || !levels.length) return -1;
    var best = 0;
    var bestScore = -1;
    for (var i = 0; i < levels.length; i++) {
      var L = levels[i];
      var w = L.width || 0;
      var h = L.height || 0;
      var score = w * h;
      if (score <= 0 && L.bitrate) score = L.bitrate;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  function initVideo() {
    if (prefersReducedMotion()) return;

    var video = document.querySelector(".hero-background-video");
    if (!video) return;

    video.setAttribute("muted", "");
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("loop", "");
    video.loop = true;
    video.setAttribute("autoplay", "");
    video.setAttribute("aria-hidden", "true");

    function tryPlay() {
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    }

    video.addEventListener("ended", tryPlay);

    var canNative =
      video.canPlayType("application/vnd.apple.mpegurl") !== "" ||
      video.canPlayType("application/x-mpegURL") !== "";

    function startNative() {
      video.src = HLS_SRC;
      video.load();
      video.addEventListener(
        "loadeddata",
        function onData() {
          tryPlay();
        },
        { once: true }
      );
      video.addEventListener(
        "error",
        function () {
          if (typeof console !== "undefined" && console.warn) {
            console.warn(
              "[hero-hls] Native HLS — cannot force max resolution; use hls.js where supported."
            );
          }
        },
        { once: true }
      );
    }

    ensureHls()
      .then(function () {
        if (window.Hls && window.Hls.isSupported()) {
          var hls = new window.Hls({
            enableWorker: false,
            lowLatencyMode: false,
            capLevelToPlayerSize: false,
            xhrSetup: function (xhr) {
              xhr.withCredentials = false;
            },
          });
          hls.loadSource(HLS_SRC);
          hls.attachMedia(video);
          hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
            var idx = pickHighestLevelIndex(hls);
            if (idx >= 0) {
              hls.autoLevelEnabled = false;
              hls.startLevel = idx;
              hls.loadLevel = idx;
              hls.currentLevel = idx;
            }
            tryPlay();
          });
          hls.on(window.Hls.Events.ERROR, function (_, data) {
            if (!data.fatal) return;
            if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
              hls.startLoad();
            } else if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
              hls.recoverMediaError();
            } else {
              hls.destroy();
              if (typeof console !== "undefined" && console.warn) {
                console.warn("[hero-hls] Fatal HLS error:", data);
              }
            }
          });
          return;
        }
        if (canNative) {
          startNative();
          return;
        }
        if (typeof console !== "undefined" && console.warn) {
          console.warn("[hero-hls] HLS not supported in this browser.");
        }
      })
      .catch(function (err) {
        if (canNative) {
          startNative();
          return;
        }
        if (typeof console !== "undefined" && console.warn) {
          console.warn("[hero-hls]", err);
        }
      });
  }

  /** After full document load, start HLS on idle so fonts / JSON are not competing with Mux. */
  function scheduleInitVideo() {
    var run = function () {
      initVideo();
    };
    var afterLoad = function () {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(run, { timeout: 2800 });
      } else {
        window.setTimeout(run, 120);
      }
    };
    if (document.readyState === "complete") {
      afterLoad();
    } else {
      window.addEventListener("load", afterLoad, { once: true });
    }
  }
  scheduleInitVideo();
})();
