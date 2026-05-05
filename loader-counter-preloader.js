/**
 * Loader Counter preloader — 0 → 100% with smooth ease (no pauses / loader stalls).
 * Inspired by Framer LoaderCounter; simplified motion only.
 */
(function () {
  var clamp = function (value, min, max) {
    return Math.max(min, Math.min(max, value));
  };

  /** Smooth ease-in-out cubic (continuous 0→1, no holds). */
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function formatNumber(value, decimals) {
    var fixed = Number(value.toFixed(decimals));
    return String(Math.round(fixed));
  }

  function getDecimalPlaces(num) {
    var str = String(num);
    var idx = str.indexOf(".");
    return idx >= 0 ? Math.min(3, str.length - idx - 1) : 0;
  }

  /** Linear-mode style duration from Framer (auto, ~1.8s for 0–100). */
  function calcDuration(from, to) {
    var range = Math.abs(to - from);
    var seconds = 1 + Math.log10(Math.max(1, range)) * 0.4;
    return clamp(seconds, 1, 2.5);
  }

  var root = document.getElementById("loader-counter-preloader");
  if (!root) return;

  var valueEl = root.querySelector("[data-lcp-value]");
  var srEl = root.querySelector("[data-lcp-sr]");
  if (!valueEl) return;

  var from = 0;
  var to = 100;
  var delay = 0;
  var decimals = Math.max(getDecimalPlaces(from), getDecimalPlaces(to));
  var durationMs = calcDuration(from, to) * 1000;

  function prefersReduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setHtmlClass(on) {
    if (on) document.documentElement.classList.add("lcp-preloader-active");
    else document.documentElement.classList.remove("lcp-preloader-active");
  }

  var lastAnnounced = -1;
  function announce(valueInt) {
    if (!srEl) return;
    if (valueInt === lastAnnounced) return;
    lastAnnounced = valueInt;
    srEl.textContent = valueInt + "%";
  }

  var loadDone = document.readyState === "complete";
  var counterDone = false;
  var dismissed = false;

  /** If `load` never fires (blocked CDN, hung font/video), do not trap the user on the preloader. */
  var loadFallbackMs = 10000;
  var loadFallbackTimer = window.setTimeout(function () {
    if (loadDone) return;
    loadDone = true;
    tryDismiss();
  }, loadFallbackMs);

  function finish() {
    if (dismissed) return;
    dismissed = true;
    window.clearTimeout(loadFallbackTimer);
    root.classList.add("lcp--done");
    setHtmlClass(false);
    if (srEl) srEl.textContent = "Complete: " + to + "%";
    window.setTimeout(function () {
      if (root.parentNode) root.parentNode.removeChild(root);
    }, 600);
  }

  function tryDismiss() {
    if (!counterDone || !loadDone) return;
    finish();
  }

  window.addEventListener("load", function () {
    window.clearTimeout(loadFallbackTimer);
    loadDone = true;
    tryDismiss();
  });

  setHtmlClass(true);

  if (prefersReduced()) {
    valueEl.textContent = formatNumber(to, decimals);
    announce(to);
    counterDone = true;
    tryDismiss();
    return;
  }

  var startTime = performance.now() + delay * 1000;
  var range = to - from;

  function tick() {
    var now = performance.now();
    var elapsed = now - startTime;
    if (elapsed < 0) {
      requestAnimationFrame(tick);
      return;
    }
    var rawProgress = clamp(elapsed / durationMs, 0, 1);
    var eased = easeInOutCubic(rawProgress);
    var value = from + range * eased;
    var display = formatNumber(value, decimals);
    valueEl.textContent = display;
    announce(parseInt(display, 10));

    if (rawProgress < 1) {
      requestAnimationFrame(tick);
    } else {
      valueEl.textContent = formatNumber(to, decimals);
      announce(to);
      counterDone = true;
      tryDismiss();
    }
  }

  requestAnimationFrame(tick);
})();
