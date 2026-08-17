/* ============================================================
   OBSIDIANA — THEME TOGGLE
   Dark/light mode, localStorage persistence,
   Canvas particle burst on toggle, optional Web Audio click
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY = 'obsidiana-theme';
  const root        = document.documentElement;

  /* ── IMMEDIATE INIT (before DOMContentLoaded to avoid flash) ── */
  // Apply saved theme immediately to prevent flash of wrong theme
  const savedTheme = localStorage.getItem(STORAGE_KEY) || 'dark';
  root.dataset.theme = savedTheme;

  /* ── WAIT FOR DOM THEN WIRE UP BUTTON ──────────────────── */
  function init() {
    const toggleBtn = document.getElementById('theme-toggle');

    // Safety: ensure data-theme is always set
    if (!root.dataset.theme) {
      root.dataset.theme = 'dark';
    }

    // Update aria-label to match current state
    if (toggleBtn) {
      updateAriaLabel(toggleBtn, root.dataset.theme);

      toggleBtn.addEventListener('click', () => {
        const current = root.dataset.theme || 'dark';
        const next    = current === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        localStorage.setItem(STORAGE_KEY, next);
        updateAriaLabel(toggleBtn, next);
        playParticleBurst(next);
        playToggleSound();
      });
    }
  }

  function updateAriaLabel(btn, theme) {
    btn.setAttribute('aria-label',
      theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
  }

  /* ── PARTICLE BURST (Canvas) ───────────────────────────── */
  function playParticleBurst(theme) {
    const canvas = document.getElementById('theme-particle-canvas');
    if (!canvas) return;

    const ctx    = canvas.getContext('2d');
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.classList.add('active');

    const btn   = document.getElementById('theme-toggle');
    const rect  = btn ? btn.getBoundingClientRect() : null;
    const cx    = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy    = rect ? rect.top  + rect.height / 2 : window.innerHeight / 2;

    const PARTICLE_COUNT = 60;
    const goldColor  = 'rgba(198, 155, 60,';
    const whiteColor = theme === 'light' ? 'rgba(10, 10, 10,' : 'rgba(255, 255, 255,';

    const particles = Array.from({ length: PARTICLE_COUNT }, () => {
      const angle  = Math.random() * Math.PI * 2;
      const speed  = 3 + Math.random() * 8;
      const isGold = Math.random() > 0.4;
      return {
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r:  1.5 + Math.random() * 3,
        alpha: 0.8 + Math.random() * 0.2,
        isGold,
      };
    });

    let startTime = null;
    const DURATION = 700;

    function animate(ts) {
      if (!startTime) startTime = ts;
      const elapsed  = ts - startTime;
      const progress = elapsed / DURATION;

      if (elapsed >= DURATION) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.classList.remove('active');
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.vy += 0.05;
        const alpha = p.alpha * (1 - progress);
        const color = p.isGold
          ? `${goldColor}${alpha})`
          : `${whiteColor}${alpha * 0.5})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      });

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  /* ── WEB AUDIO CLICK SOUND ─────────────────────────────── */
  function playToggleSound() {
    try {
      const actx = new (window.AudioContext || window.webkitAudioContext)();
      const osc  = actx.createOscillator();
      const gain = actx.createGain();

      osc.connect(gain);
      gain.connect(actx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, actx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, actx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.12, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.2);

      osc.start(actx.currentTime);
      osc.stop(actx.currentTime + 0.2);
      osc.onended = () => actx.close();
    } catch (e) {
      // Web Audio not available
    }
  }

  /* ── BOOT ──────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // DOM already ready (script loaded late / defer)
    init();
  }

})();
