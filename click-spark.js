/**
 * ClickSpark — vanilla port of React Bits (David Haz).
 * Full-viewport canvas; sparks on primary-button clicks (not on form fields).
 */
(function () {
  const config = {
    sparkColor: "#e4e4e7",
    sparkSize: 10,
    sparkRadius: 15,
    sparkCount: 8,
    duration: 400,
    easing: "ease-out",
    extraScale: 1,
  };

  function easeFunc(t) {
    switch (config.easing) {
      case "linear":
        return t;
      case "ease-in":
        return t * t;
      case "ease-in-out":
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      default:
        return t * (2 - t);
    }
  }

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9998",
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let sparks = [];
  let resizeTimer;

  function resizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeCanvas, 100);
  }

  window.addEventListener("resize", onResize, { passive: true });
  resizeCanvas();

  let animationId;

  function draw(timestamp) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    sparks = sparks.filter((spark) => {
      const elapsed = timestamp - spark.startTime;
      if (elapsed >= config.duration) {
        return false;
      }

      const progress = elapsed / config.duration;
      const eased = easeFunc(progress);
      const distance = eased * config.sparkRadius * config.extraScale;
      const lineLength = config.sparkSize * (1 - eased);

      const x1 = spark.x + distance * Math.cos(spark.angle);
      const y1 = spark.y + distance * Math.sin(spark.angle);
      const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle);
      const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle);

      ctx.strokeStyle = config.sparkColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      return true;
    });

    animationId = requestAnimationFrame(draw);
  }

  animationId = requestAnimationFrame(draw);

  document.addEventListener(
    "click",
    (e) => {
      if (e.button !== 0) return;
      const el = e.target;
      if (
        el.closest(
          "input, textarea, select, option, label, [contenteditable='true']"
        )
      ) {
        return;
      }

      const x = e.clientX;
      const y = e.clientY;
      const now = performance.now();
      for (let i = 0; i < config.sparkCount; i++) {
        sparks.push({
          x,
          y,
          angle: (2 * Math.PI * i) / config.sparkCount,
          startTime: now,
        });
      }
    },
    true
  );
})();
