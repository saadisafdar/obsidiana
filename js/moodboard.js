/* ============================================================
   OBSIDIANA — MOODBOARD BUILDER
   Drag-and-drop with grid snapping, localStorage, PNG export
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY = 'obsidiana-moodboard';
  const GRID_SIZE   = 40; // px — snap grid unit

  /* ── DOM REFS ──────────────────────────────────────────── */
  const canvas      = document.getElementById('moodboard-canvas');
  const sidebar     = document.getElementById('moodboard-sidebar');
  const saveBtn     = document.getElementById('moodboard-save');
  const clearBtn    = document.getElementById('moodboard-clear');
  const exportBtn   = document.getElementById('moodboard-export');
  const sidebarItems = document.querySelectorAll('.moodboard-sidebar-item');

  if (!canvas) return;

  /* ── STATE ─────────────────────────────────────────────── */
  let moodboardItems = [];   // { id, src, x, y, w, h }
  let draggingEl     = null;
  let dragOffset     = { x: 0, y: 0 };
  let isDraggingFromSidebar = false;

  /* ── LOAD FROM LOCALSTORAGE ────────────────────────────── */
  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        moodboardItems = JSON.parse(saved);
        moodboardItems.forEach(item => renderItem(item));
      }
    } catch (e) { /* Silent fail */ }
  }

  /* ── SAVE TO LOCALSTORAGE ──────────────────────────────── */
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(moodboardItems));
    } catch (e) { /* Quota exceeded — graceful fail */ }
  }

  /* ── SNAP TO GRID ──────────────────────────────────────── */
  function snap(value) {
    return Math.round(value / GRID_SIZE) * GRID_SIZE;
  }

  /* ── RENDER ITEM ON CANVAS ─────────────────────────────── */
  function renderItem(itemData) {
    const el = document.createElement('div');
    el.className   = 'moodboard-placed-item';
    el.dataset.id  = itemData.id;
    el.style.left  = `${itemData.x}px`;
    el.style.top   = `${itemData.y}px`;
    el.style.width  = `${itemData.w || 160}px`;
    el.style.height = `${itemData.h || 120}px`;
    el.style.transform = 'translateZ(0)';

    const img = document.createElement('img');
    img.src = itemData.src;
    img.alt = itemData.alt || 'Moodboard item';
    img.draggable = false;
    el.appendChild(img);

    // Remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'moodboard-item-remove';
    removeBtn.innerHTML = '&times;';
    removeBtn.setAttribute('aria-label', 'Remove item');
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeItem(itemData.id, el);
    });
    el.appendChild(removeBtn);

    // Make draggable within canvas
    el.addEventListener('mousedown', (e) => startDragCanvas(e, el, itemData));

    canvas.appendChild(el);
  }

  /* ── REMOVE ITEM ───────────────────────────────────────── */
  function removeItem(id, el) {
    el.style.transform = 'scale(0.8) translateZ(0)';
    el.style.opacity   = '0';
    el.style.transition = 'transform 0.25s ease, opacity 0.25s ease';
    setTimeout(() => el.remove(), 250);
    moodboardItems = moodboardItems.filter(i => i.id !== id);
    saveState();
  }

  /* ── DRAG & CLICK FROM SIDEBAR ────────────────────────── */
  sidebarItems.forEach(item => {
    let startX = 0;
    let startY = 0;
    let hasMoved = false;

    // Helper: Add item directly to canvas at calculated position
    function addItemToCanvas(src, alt) {
      const id = `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const w  = 160;
      const h  = 120;
      const count = moodboardItems.length;
      const canvasRect = canvas.getBoundingClientRect();
      const cols = Math.max(1, Math.floor((canvasRect.width - 40) / (w + 20)));
      const row = Math.floor(count / cols);
      const col = count % cols;
      const x = snap(40 + col * (w + 20));
      const y = snap(40 + (row % 3) * (h + 20));

      const newItem = { id, src, alt, x, y, w, h };
      moodboardItems.push(newItem);
      renderItem(newItem);
      saveState();

      // Brief pulse feedback on canvas
      canvas.classList.add('drop-active');
      setTimeout(() => canvas.classList.remove('drop-active'), 300);
    }

    // Click to add
    item.addEventListener('click', (e) => {
      if (hasMoved) return;
      addItemToCanvas(item.dataset.src, item.dataset.alt || '');
    });

    // Drag from sidebar
    item.addEventListener('mousedown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
      hasMoved = false;

      const src = item.dataset.src;
      const alt = item.dataset.alt || '';
      const id  = `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const w   = 160;
      const h   = 120;

      let ghost = null;

      function onMove(ev) {
        if (!hasMoved) {
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (dist > 5) {
            hasMoved = true;
            ghost = document.createElement('div');
            ghost.className = 'moodboard-drag-ghost';
            ghost.style.cssText = `
              position: fixed; pointer-events: none; z-index: 9990;
              width: ${w}px; height: ${h}px; opacity: 0.85;
              border: 2px solid var(--color-gold);
              border-radius: var(--radius-md); overflow: hidden;
              transform: translate3d(${ev.clientX - w / 2}px, ${ev.clientY - h / 2}px, 0);
              box-shadow: 0 10px 30px rgba(0,0,0,0.8), 0 0 20px rgba(198, 155, 60, 0.4);
            `;
            const ghostImg = document.createElement('img');
            ghostImg.src = src;
            ghostImg.style.cssText = 'width:100%;height:100%;object-fit:cover;';
            ghostImg.draggable = false;
            ghost.appendChild(ghostImg);
            document.body.appendChild(ghost);
            isDraggingFromSidebar = true;
          }
        }

        if (ghost) {
          ghost.style.transform = `translate3d(${ev.clientX - w / 2}px, ${ev.clientY - h / 2}px, 0)`;
          const canvasRect = canvas.getBoundingClientRect();
          const over = ev.clientX >= canvasRect.left && ev.clientX <= canvasRect.right &&
                       ev.clientY >= canvasRect.top  && ev.clientY <= canvasRect.bottom;
          canvas.classList.toggle('drop-active', over);
        }
      }

      function onUp(ev) {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup',   onUp);

        if (ghost) {
          ghost.remove();
          isDraggingFromSidebar = false;
          canvas.classList.remove('drop-active');

          const canvasRect = canvas.getBoundingClientRect();
          if (
            ev.clientX >= canvasRect.left && ev.clientX <= canvasRect.right &&
            ev.clientY >= canvasRect.top  && ev.clientY <= canvasRect.bottom
          ) {
            const localX = snap(ev.clientX - canvasRect.left - w / 2);
            const localY = snap(ev.clientY - canvasRect.top  - h / 2);
            const newItem = { id, src, alt, x: Math.max(0, localX), y: Math.max(0, localY), w, h };
            moodboardItems.push(newItem);
            renderItem(newItem);
            saveState();
          }
        }
      }

      document.addEventListener('mousemove', onMove, { passive: true });
      document.addEventListener('mouseup',   onUp);
    });
  });

  /* ── DRAG WITHIN CANVAS ────────────────────────────────── */
  function startDragCanvas(e, el, itemData) {
    e.preventDefault();
    draggingEl = el;
    el.classList.add('is-dragging');
    document.body.classList.add('cursor--drag');

    const rect    = el.getBoundingClientRect();
    dragOffset    = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    function onMove(ev) {
      const canvasRect = canvas.getBoundingClientRect();
      const rawX = ev.clientX - canvasRect.left - dragOffset.x;
      const rawY = ev.clientY - canvasRect.top  - dragOffset.y;
      const x = snap(Math.max(0, Math.min(rawX, canvasRect.width  - itemData.w)));
      const y = snap(Math.max(0, Math.min(rawY, canvasRect.height - itemData.h)));

      el.style.left = `${x}px`;
      el.style.top  = `${y}px`;
      itemData.x = x;
      itemData.y = y;
    }

    function onUp() {
      el.classList.remove('is-dragging');
      document.body.classList.remove('cursor--drag');
      draggingEl = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      saveState();
    }

    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseup',   onUp);
  }

  /* ── CLEAR CANVAS ──────────────────────────────────────── */
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const items = canvas.querySelectorAll('.moodboard-placed-item');
      items.forEach(el => {
        el.style.transition = 'transform 0.25s ease, opacity 0.25s ease';
        el.style.transform  = 'scale(0.7) translateZ(0)';
        el.style.opacity    = '0';
        setTimeout(() => el.remove(), 250);
      });
      moodboardItems = [];
      saveState();
    });
  }

  /* ── SAVE (persist) ────────────────────────────────────── */
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      saveState();
      // Visual feedback
      saveBtn.textContent = 'Saved!';
      setTimeout(() => { saveBtn.textContent = 'Save Board'; }, 1500);
    });
  }

  /* ── EXPORT AS PNG ─────────────────────────────────────── */
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      try {
        // Use html2canvas-like approach: draw placed items onto an offscreen canvas
        const offscreen = document.createElement('canvas');
        const rect      = canvas.getBoundingClientRect();
        offscreen.width  = rect.width;
        offscreen.height = rect.height;
        const ctx = offscreen.getContext('2d');

        // Background
        ctx.fillStyle = '#1E1E1E';
        ctx.fillRect(0, 0, offscreen.width, offscreen.height);

        // Draw each item
        const drawPromises = moodboardItems.map(item => {
          return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              ctx.drawImage(img, item.x, item.y, item.w, item.h);
              resolve();
            };
            img.onerror = resolve;
            img.src = item.src;
          });
        });

        await Promise.all(drawPromises);

        const link    = document.createElement('a');
        link.download = 'obsidiana-moodboard.png';
        link.href     = offscreen.toDataURL('image/png');
        link.click();
      } catch (e) {
        console.warn('Moodboard export failed:', e);
      }
    });
  }

  /* ── INIT ──────────────────────────────────────────────── */
  loadState();

})();
