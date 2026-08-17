/* ============================================================
   OBSIDIANA — CUSTOM CURSOR
   Gold dot + ring (DOM), Canvas trail, magnetic buttons,
   click particle burst
   ============================================================ */

(function () {
  'use strict';

  /* ── STATE ─────────────────────────────────────────────── */
  const state = {
    mouseX: 0, mouseY: 0,
    dotX: 0,   dotY: 0,
    ringX: 0,  ringY: 0,
    isHover: false,
    isVisible: false,
    raf: null,
  };

  /* ── ELEMENTS ──────────────────────────────────────────── */
  const dot    = document.getElementById('cursor-dot');
  const ring   = document.getElementById('cursor-ring');
  const canvas = document.getElementById('cursor-canvas');
  const ctx    = canvas ? canvas.getContext('2d') : null;

  if (!dot || !ring || !canvas || !ctx) return;

  /* ── CANVAS RESIZE ─────────────────────────────────────── */
  function resizeCanvas() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });

  /* ── TRAIL PARTICLES ───────────────────────────────────── */
  const trail = [];
  const TRAIL_LENGTH = 18;
  const TRAIL_DECAY  = 0.07;

  function spawnTrailDot() {
    trail.push({
      x:     state.mouseX,
      y:     state.mouseY,
      alpha: 0.5,
      r:     state.isHover ? 5 : 3,
    });
    if (trail.length > TRAIL_LENGTH) trail.shift();
  }

  /* ── ANIMATION LOOP ────────────────────────────────────── */
  function animate() {
    state.raf = requestAnimationFrame(animate);

    // Lerp dot toward mouse (tight follow)
    state.dotX  += (state.mouseX - state.dotX)  * 0.22;
    state.dotY  += (state.mouseY - state.dotY)  * 0.22;
    // Lerp ring toward mouse (slower, lags behind)
    state.ringX += (state.mouseX - state.ringX) * 0.10;
    state.ringY += (state.mouseY - state.ringY) * 0.10;

    dot.style.left = `${state.dotX}px`;
    dot.style.top  = `${state.dotY}px`;
    ring.style.left = `${state.ringX}px`;
    ring.style.top  = `${state.ringY}px`;

    // Trail canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    spawnTrailDot();

    trail.forEach((p, i) => {
      p.alpha -= TRAIL_DECAY;
      if (p.alpha <= 0) return;
      const progress = i / TRAIL_LENGTH;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * progress, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(198, 155, 60, ${p.alpha * progress})`;
      ctx.fill();
    });
  }

  /* ── MOUSE EVENTS ──────────────────────────────────────── */
  document.addEventListener('mousemove', (e) => {
    state.mouseX = e.clientX;
    state.mouseY = e.clientY;

    if (!state.isVisible) {
      state.dotX = e.clientX;
      state.dotY = e.clientY;
      state.ringX = e.clientX;
      state.ringY = e.clientY;
      state.isVisible = true;
      document.body.classList.remove('cursor--hidden');
    }
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    document.body.classList.add('cursor--hidden');
    state.isVisible = false;
  });

  document.addEventListener('mouseenter', () => {
    document.body.classList.remove('cursor--hidden');
    state.isVisible = true;
  });

  /* ── HOVER STATE for interactive elements ──────────────── */
  const hoverTargets = 'a, button, [data-cursor="hover"], .product-card, .swatch, .moodboard-item';

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverTargets)) {
      document.body.classList.add('cursor--hover');
    }
  }, { passive: true });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverTargets)) {
      document.body.classList.remove('cursor--hover');
    }
  }, { passive: true });

  /* ── CLICK PARTICLE BURST ──────────────────────────────── */
  document.addEventListener('click', (e) => {
    document.body.classList.add('cursor--click');
    setTimeout(() => document.body.classList.remove('cursor--click'), 200);
    spawnClickBurst(e.clientX, e.clientY);
  });

  /**
   * Spawns a short-lived particle burst at click position using Canvas.
   * @param {number} x
   * @param {number} y
   */
  function spawnClickBurst(x, y) {
    const burstCanvas = document.createElement('canvas');
    burstCanvas.style.cssText = `
      position: fixed; left: 0; top: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 9998;
    `;
    burstCanvas.width  = window.innerWidth;
    burstCanvas.height = window.innerHeight;
    document.body.appendChild(burstCanvas);
    const bctx = burstCanvas.getContext('2d');

    const PARTICLE_COUNT = 12;
    const particles = Array.from({ length: PARTICLE_COUNT }, () => {
      const angle  = (Math.random() * Math.PI * 2);
      const speed  = 1.5 + Math.random() * 4;
      const radius = 2 + Math.random() * 3;
      return {
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        r: radius,
        gold: Math.random() > 0.5, // Mix gold and white
      };
    });

    let startTime = null;
    const DURATION = 600;

    function animateBurst(ts) {
      if (!startTime) startTime = ts;
      const elapsed = ts - startTime;
      if (elapsed >= DURATION) {
        burstCanvas.remove();
        return;
      }

      bctx.clearRect(0, 0, burstCanvas.width, burstCanvas.height);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08; // Gravity
        p.alpha = 1 - elapsed / DURATION;

        bctx.beginPath();
        bctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        const color = p.gold ? `rgba(198, 155, 60, ${p.alpha})` : `rgba(232, 197, 106, ${p.alpha})`;
        bctx.fillStyle = color;
        bctx.fill();
      });

      requestAnimationFrame(animateBurst);
    }
    requestAnimationFrame(animateBurst);
  }

  /* ── MAGNETIC BUTTON EFFECT ────────────────────────────── */
  /**
   * Applies magnetic pull to buttons with data-magnetic attribute.
   * The cursor is attracted to the button center on proximity.
   */
  function initMagnetic() {
    const magneticEls = document.querySelectorAll('[data-magnetic]');

    magneticEls.forEach(el => {
      el.addEventListener('mousemove', (e) => {
        const rect    = el.getBoundingClientRect();
        const centerX = rect.left + rect.width  / 2;
        const centerY = rect.top  + rect.height / 2;
        const dx      = (e.clientX - centerX) * 0.28;
        const dy      = (e.clientY - centerY) * 0.28;

        el.style.transform = `translate(${dx}px, ${dy}px) translateZ(0)`;
        el.style.transition = 'transform 0.15s ease-out';
      });

      el.addEventListener('mouseleave', () => {
        el.style.transform = 'translate(0, 0) translateZ(0)';
        el.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
      });
    });
  }

  /* ── INIT ──────────────────────────────────────────────── */
  animate();
  initMagnetic();

  // Expose re-init for dynamic content
  window.obsidiana = window.obsidiana || {};
  window.obsidiana.reinitMagnetic = initMagnetic;

})();
