/**
 * Site-wide background grid — one cell pulses per hover (no spreading wave).
 * Inspired by Framer BackgroundRippleEffect styling; interaction is local to the hovered cell.
 */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function initBackgroundRipple() {
  const CELL = 56;
  const LOCAL_PULSE_MS = 320;
  const MAX_CELLS = window.matchMedia('(pointer: coarse)').matches ? 480 : 900;

  const layer = document.createElement('div');
  layer.id = 'site-bg-ripple';
  layer.setAttribute('aria-hidden', 'true');
  const inner = document.createElement('div');
  inner.className = 'site-bg-ripple__grid';
  layer.appendChild(inner);
  document.body.prepend(layer);

  let cols = 0;
  let rows = 0;
  let cells = [];
  const useWAAPI = typeof Element.prototype.animate === 'function';

  let lastHoverCellKey = '';
  let lastHoverRippleTs = 0;
  function resetHoverCell() {
    lastHoverCellKey = '';
  }
  const HOVER_COOLDOWN_MS = window.matchMedia('(pointer: coarse)').matches ? 120 : 72;

  function buildGrid() {
    inner.replaceChildren();
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    cols = Math.ceil(vw / CELL) + 2;
    rows = Math.ceil(vh / CELL) + 2;
    let total = cols * rows;
    if (total > MAX_CELLS) {
      cols = Math.min(cols, Math.floor(MAX_CELLS / rows));
      total = cols * rows;
      if (total > MAX_CELLS) {
        rows = Math.floor(MAX_CELLS / cols);
      }
    }

    inner.style.gridTemplateColumns = `repeat(${cols}, ${CELL}px)`;
    inner.style.gridTemplateRows = `repeat(${rows}, ${CELL}px)`;
    inner.style.width = `${cols * CELL}px`;
    inner.style.height = `${rows * CELL}px`;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < rows * cols; i++) {
      const el = document.createElement('div');
      el.className = 'bg-ripple-cell';
      el.dataset.row = String(Math.floor(i / cols));
      el.dataset.col = String(i % cols);
      frag.appendChild(el);
    }
    inner.appendChild(frag);
    cells = [...inner.children];
    lastHoverCellKey = '';
  }

  function cancelCellAnimations(cell) {
    if (typeof cell.getAnimations === 'function') {
      cell.getAnimations().forEach((a) => {
        try {
          a.cancel();
        } catch (_) {}
      });
    }
  }

  function pulseCellWAAPI(cell, delayMs, durationMs) {
    cancelCellAnimations(cell);
    cell.animate(
      [
        { opacity: 0.4, transform: 'scale(1)' },
        { opacity: 1, transform: 'scale(1.1)' },
        { opacity: 0.4, transform: 'scale(1)' },
      ],
      {
        delay: delayMs,
        duration: durationMs,
        easing: 'ease-out',
        fill: 'both',
      }
    );
  }

  function pulseCellCSS(cell, delayS, durS) {
    cancelCellAnimations(cell);
    cell.style.setProperty('--ripple-delay', `${delayS}s`);
    cell.style.setProperty('--ripple-dur', `${durS}s`);
    cell.classList.remove('bg-ripple-cell--pulse');
    void cell.offsetWidth;
    cell.classList.add('bg-ripple-cell--pulse');
    const onEnd = (e) => {
      if (e.animationName !== 'bgRipplePulse') return;
      cell.classList.remove('bg-ripple-cell--pulse');
      cell.removeEventListener('animationend', onEnd);
    };
    cell.addEventListener('animationend', onEnd);
  }

  function pulseSingleHoveredCell(clientX, clientY) {
    if (!cells.length) return;
    const gRect = inner.getBoundingClientRect();
    const relX = clientX - gRect.left;
    const relY = clientY - gRect.top;
    const col = Math.max(0, Math.min(cols - 1, Math.floor(relX / CELL)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(relY / CELL)));
    const idx = row * cols + col;
    const cell = cells[idx];
    if (!cell) return;

    cells.forEach((c) => {
      if (c !== cell) cancelCellAnimations(c);
    });

    if (useWAAPI) {
      pulseCellWAAPI(cell, 0, LOCAL_PULSE_MS);
    } else {
      pulseCellCSS(cell, 0, LOCAL_PULSE_MS / 1000);
    }
  }

  function shouldIgnoreTarget(t) {
    return t && typeof t.closest === 'function' && t.closest('[data-no-bg-ripple]');
  }

  function onPointerMove(e) {
    if (shouldIgnoreTarget(e.target)) return;
    if (e.pointerType === 'mouse' && e.buttons !== 0) return;

    if (!cells.length) return;
    const gRect = inner.getBoundingClientRect();
    const relX = e.clientX - gRect.left;
    const relY = e.clientY - gRect.top;
    if (relX < 0 || relY < 0 || relX > gRect.width || relY > gRect.height) {
      lastHoverCellKey = '';
      return;
    }

    const col = Math.max(0, Math.min(cols - 1, Math.floor(relX / CELL)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(relY / CELL)));
    const key = `${row},${col}`;
    if (key === lastHoverCellKey) return;

    const now = performance.now();
    if (now - lastHoverRippleTs < HOVER_COOLDOWN_MS) return;

    lastHoverCellKey = key;
    lastHoverRippleTs = now;
    pulseSingleHoveredCell(e.clientX, e.clientY);
  }

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetHoverCell);
  window.addEventListener('blur', resetHoverCell);

  buildGrid();
  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(buildGrid, 120);
  });
  }

  function scheduleRipple() {
    var go = function () {
      initBackgroundRipple();
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(go, { timeout: 2200 });
    } else if (document.readyState === 'complete') {
      window.setTimeout(go, 150);
    } else {
      window.addEventListener(
        'load',
        function () {
          window.setTimeout(go, 150);
        },
        { once: true }
      );
    }
  }
  scheduleRipple();
})();
