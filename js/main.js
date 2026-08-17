/* ============================================================
   OBSIDIANA — MAIN.JS
   Lenis init, parallax scroll, IntersectionObserver reveals,
   kinetic gallery, tilt effects, cart, modals, ripple
   ============================================================ */

import { debounce, throttle, observeReveal, animateRipple, trapFocus, lerp, clamp } from './utils.js';

/* ============================================================
   1. LENIS SMOOTH SCROLL INIT
   ============================================================ */
const lenis = new Lenis({
  lerp: 0.1,
  smoothWheel: true,
  autoRaf: false,
  orientation: 'vertical',
});

// RAF loop — Lenis requires its own tick
function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

/* ============================================================
   2. INTERSECTION OBSERVER REVEALS
   ============================================================ */
// Trigger CSS transition classes for fade-up and clip-path reveals
observeReveal('.animate-fade-up', { rootMargin: '0px 0px 50px 0px', threshold: 0.01 });
observeReveal('.card-reveal-wrap', { rootMargin: '0px 0px -60px 0px', threshold: 0.05 });
observeReveal('.section-label',   { threshold: 0.3 });

/* ============================================================
   3. PARALLAX SCROLL — multi-layer depth planes
   ============================================================ */
const parallaxElements = document.querySelectorAll('[data-parallax]');

function updateParallax() {
  const scrollY = lenis.scroll;
  parallaxElements.forEach(el => {
    const speed  = parseFloat(el.dataset.parallax) || 0.3;
    const rect   = el.getBoundingClientRect();
    const center = rect.top + rect.height / 2 - window.innerHeight / 2;
    const offset = center * speed;
    el.style.transform = `translateY(${offset}px) translateZ(0)`;
  });
}

lenis.on('scroll', throttle(updateParallax, 16)); // ~60fps cap

/* ============================================================
   4. HERO TEXT WORD REVEAL
   ============================================================ */
function initHeroReveal() {
  // Title styled directly via CSS gradient for crisp visual rendering
}

/* ============================================================
   5. KINETIC HORIZONTAL GALLERY (Featured Products)
   Featured section removed — stub kept for safety
   ============================================================ */
function initKineticGallery() {
  // Featured gallery section removed — no-op
}

/* ============================================================
   5b. CATALOGUE FILTER + VIEW MORE
   Default: All → show 6 products + "View More" button.
   Category click → show only matching, hide button.
   ============================================================ */
function initCatalogue() {
  const allCards   = Array.from(document.querySelectorAll('#product-grid [data-product-card]'));
  const filterTags = document.querySelectorAll('[data-filter-tag]');
  const viewAllBtn = document.getElementById('view-all-btn');
  const countEl    = document.getElementById('result-count');

  // IDs of the first 6 products shown by default
  const DEFAULT_VISIBLE_IDS = ['p001','p002','p003','p004','p005','p006'];

  let currentFilter  = 'all';
  let viewMoreActive = false;

  function getCardWrap(card) {
    return card.closest('.card-reveal-wrap') || card;
  }

  function applyFilter(tag) {
    currentFilter  = tag;
    viewMoreActive = false;
    let visible = 0;

    allCards.forEach(card => {
      const wrap     = getCardWrap(card);
      // ONLY match data-category (not data-tags) to avoid cross-contamination
      const category = (card.dataset.category || '').toLowerCase();
      const id       = card.dataset.productId || '';

      let show = false;
      if (tag === 'all') {
        show = DEFAULT_VISIBLE_IDS.includes(id);
      } else {
        show = category === tag;
      }

      wrap.hidden = !show;
      if (show) visible++;
    });

    // "View More / View Less" button: only for 'all'
    if (viewAllBtn) {
      viewAllBtn.hidden = (tag !== 'all');
      const btnText = document.getElementById('view-all-btn-text');
      const btnIcon = document.getElementById('view-all-btn-icon');
      if (btnText) btnText.textContent = 'View More';
      if (btnIcon) {
        btnIcon.innerHTML = '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>';
      }
    }

    // Update count
    if (countEl) {
      if (tag === 'all') {
        countEl.textContent = `${visible} of ${allCards.length} pieces`;
      } else {
        countEl.textContent = `${visible} piece${visible !== 1 ? 's' : ''}`;
      }
    }
  }

  // Expose globally for search.js integration
  window.__obsidianaApplyFilter = () => applyFilter(currentFilter);

  // Wire filter tags
  filterTags.forEach(btn => {
    btn.addEventListener('click', () => {
      filterTags.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      applyFilter(btn.dataset.filterTag);
    });
  });

  // Wire "View More / View Less" toggle
  if (viewAllBtn) {
    const btnText = document.getElementById('view-all-btn-text');
    const btnIcon = document.getElementById('view-all-btn-icon');

    viewAllBtn.addEventListener('click', () => {
      viewMoreActive = !viewMoreActive;

      allCards.forEach(card => {
        const wrap = getCardWrap(card);
        const id   = card.dataset.productId || '';
        if (viewMoreActive) {
          wrap.hidden = false;
        } else {
          wrap.hidden = !DEFAULT_VISIBLE_IDS.includes(id);
        }
      });

      if (btnText) {
        btnText.textContent = viewMoreActive ? 'View Less' : 'View More';
      }
      if (btnIcon) {
        btnIcon.innerHTML = viewMoreActive
          ? '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>'
          : '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>';
      }

      if (countEl) {
        countEl.textContent = viewMoreActive
          ? `${allCards.length} pieces`
          : `${DEFAULT_VISIBLE_IDS.length} of ${allCards.length} pieces`;
      }

      if (!viewMoreActive) {
        document.getElementById('listing')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // Apply default state on load
  applyFilter('all');
}

function initKineticGallery_UNUSED() {
  const track   = document.getElementById('featured-track');
  if (!track) return;

  let startX   = 0;
  let scrollLeft = 0;
  let isDown   = false;
  let velX     = 0;
  let lastX    = 0;
  let momentumId;

  track.addEventListener('mousedown', (e) => {
    isDown     = true;
    startX     = e.pageX - track.offsetLeft;
    scrollLeft = track.scrollLeft;
    lastX      = e.pageX;
    cancelAnimationFrame(momentumId);
    track.style.cursor = 'grabbing';
    document.body.classList.add('cursor--drag');
  });

  document.addEventListener('mouseup', () => {
    if (!isDown) return;
    isDown = false;
    track.style.cursor = 'grab';
    document.body.classList.remove('cursor--drag');
    // Apply momentum
    applyMomentum();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    velX = e.pageX - lastX;
    lastX = e.pageX;
    const x    = e.pageX - track.offsetLeft;
    const walk = (x - startX) * 1.2;
    track.scrollLeft = scrollLeft - walk;
  });

  function applyMomentum() {
    function tick() {
      if (Math.abs(velX) < 0.5) return;
      track.scrollLeft -= velX;
      velX *= 0.93; // Friction
      momentumId = requestAnimationFrame(tick);
    }
    tick();
  }

  // Touch support
  let touchStartX = 0;
  track.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    scrollLeft  = track.scrollLeft;
  }, { passive: true });

  track.addEventListener('touchmove', e => {
    const dx = touchStartX - e.touches[0].clientX;
    track.scrollLeft = scrollLeft + dx;
  }, { passive: true });
}

/* ============================================================
   6. 3D TILT EFFECT on product cards
   perspective + rotateX/rotateY via CSS custom properties
   ============================================================ */
function initTiltEffect() {
  const tiltCards = document.querySelectorAll('[data-tilt]');

  tiltCards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect   = card.getBoundingClientRect();
      const cx     = rect.left + rect.width  / 2;
      const cy     = rect.top  + rect.height / 2;
      const dx     = (e.clientX - cx) / (rect.width  / 2);
      const dy     = (e.clientY - cy) / (rect.height / 2);
      const maxTilt = 8; // degrees

      card.style.setProperty('--tilt-x', `${-dy * maxTilt}deg`);
      card.style.setProperty('--tilt-y', `${dx  * maxTilt}deg`);
      card.classList.add('tilt-active');
      card.classList.remove('tilt-reset');
    });

    card.addEventListener('mouseleave', () => {
      card.classList.remove('tilt-active');
      card.classList.add('tilt-reset');
    });

    card.addEventListener('transitionend', () => {
      if (card.classList.contains('tilt-reset')) {
        card.classList.remove('tilt-reset');
      }
    });
  });

  /* ── Mobile: DeviceOrientation tilt ─────────────────────── */
  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', throttle((e) => {
      const beta  = clamp(e.beta  || 0, -30, 30);
      const gamma = clamp(e.gamma || 0, -30, 30);

      tiltCards.forEach(card => {
        card.style.setProperty('--tilt-x', `${beta  * 0.2}deg`);
        card.style.setProperty('--tilt-y', `${gamma * 0.2}deg`);
        card.classList.add('tilt-active');
      });
    }, 33), { passive: true });
  }
}

/* ============================================================
   7. QUICK VIEW MODAL
   ============================================================ */
let removeFocusTrap = null;

function initModals() {
  const backdrop = document.getElementById('modal-backdrop');
  const modal    = document.getElementById('quick-view-modal');
  if (!backdrop || !modal) return;

  // Open modal from any "Quick View" button
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-quickview]');
    if (!trigger) return;

    // Populate modal content from data attributes
    const productId = trigger.dataset.quickview;
    populateModal(productId);

    backdrop.classList.add('is-open');
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    lenis.stop();

    // Focus trap
    const panel = modal.querySelector('.modal__panel');
    if (panel) {
      removeFocusTrap = trapFocus(panel);
    }
  });

  // Close
  function closeModal() {
    backdrop.classList.remove('is-open');
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    lenis.start();
    if (removeFocusTrap) {
      removeFocusTrap();
      removeFocusTrap = null;
    }
  }

  backdrop.addEventListener('click', closeModal);
  modal.querySelector('.modal__close')?.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

/**
 * Populates quick view modal with product data.
 * Product data is embedded in the product cards via data-* attributes.
 * @param {string} productId
 */
function populateModal(productId) {
  const sourceCard = document.querySelector(`[data-product-id="${productId}"]`);
  if (!sourceCard) return;

  const modal    = document.getElementById('quick-view-modal');
  const name     = sourceCard.dataset.name     || '';
  const price    = sourceCard.dataset.price    || '';
  const category = sourceCard.dataset.category || '';
  const desc     = sourceCard.dataset.desc     || '';
  const imgSrc   = sourceCard.querySelector('.product-card__img')?.src || '';

  modal.querySelector('.modal__category').textContent = category;
  modal.querySelector('.modal__title').textContent    = name;
  modal.querySelector('.modal__price').textContent    = price;
  modal.querySelector('.modal__desc').textContent     = desc;

  // Store current product id on the add-to-cart button inside modal
  const modalCartBtn = modal.querySelector('#modal-add-to-cart');
  if (modalCartBtn) modalCartBtn.dataset.addToCart = productId;

  const imgEl = modal.querySelector('.modal__visual img');
  if (imgEl) { imgEl.src = imgSrc; imgEl.alt = name; }

  // Wishlist heart — update icon state from localStorage
  updateWishlistIcon(productId);
}

/* ============================================================
   7b. WISHLIST (heart button in modal)
   ============================================================ */
let wishlist = JSON.parse(localStorage.getItem('obsidiana-wishlist') || '[]');

function updateWishlistIcon(productId) {
  const btn = document.getElementById('modal-wishlist');
  if (!btn) return;
  btn.dataset.wishlistId = productId;
  const inList = wishlist.includes(productId);
  btn.setAttribute('aria-label', inList ? 'Remove from wishlist' : 'Save to wishlist');
  btn.setAttribute('title', inList ? 'Saved ♥' : 'Add to wishlist');
  // Fill or outline the heart SVG
  const svg = btn.querySelector('svg');
  if (svg) {
    const path = svg.querySelector('path');
    if (path) {
      path.setAttribute('fill', inList ? 'var(--color-gold)' : 'none');
      path.setAttribute('stroke', 'var(--color-gold)');
    }
  }
  btn.style.borderColor = inList ? 'var(--color-gold)' : '';
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('#modal-wishlist');
  if (!btn) return;
  const productId = btn.dataset.wishlistId;
  if (!productId) return;

  const wasInList = wishlist.includes(productId);
  if (wasInList) {
    wishlist = wishlist.filter(id => id !== productId);
  } else {
    wishlist.push(productId);
  }
  localStorage.setItem('obsidiana-wishlist', JSON.stringify(wishlist));
  updateWishlistIcon(productId);

  // Toast notification
  showToast(wasInList ? 'Removed from wishlist' : '♥ Saved to wishlist');

  // Brief visual pulse
  btn.style.transform = 'scale(1.3)';
  setTimeout(() => { btn.style.transform = ''; }, 200);
});

function showToast(msg) {
  let toast = document.getElementById('obs-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'obs-toast';
    toast.style.cssText = `
      position:fixed;bottom:2rem;left:50%;transform:translateX(-50%) translateY(1rem);
      background:rgba(10,10,10,0.92);border:1px solid var(--color-gold);
      color:var(--color-gold);padding:0.65rem 1.4rem;border-radius:2rem;
      font-family:var(--font-heading);font-size:0.78rem;letter-spacing:0.08em;
      z-index:9999;pointer-events:none;opacity:0;
      transition:opacity 0.25s ease,transform 0.25s ease;text-transform:uppercase;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(1rem)';
  }, 2200);
}

/* ============================================================
   8. CART DRAWER
   ============================================================ */
let cartItems = JSON.parse(localStorage.getItem('obsidiana-cart') || '[]');

function initCart() {
  const cartDrawer  = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const cartOpenBtns = document.querySelectorAll('[data-open-cart]');
  const cartClose   = document.getElementById('cart-close');

  if (!cartDrawer) return;

  function openCart() {
    cartDrawer.classList.add('is-open');
    cartBackdrop?.classList.add('is-open');
    lenis.stop();
    renderCartItems();
  }

  function closeCart() {
    cartDrawer.classList.remove('is-open');
    cartBackdrop?.classList.remove('is-open');
    lenis.start();
  }

  cartOpenBtns.forEach(btn => btn.addEventListener('click', openCart));
  cartClose?.addEventListener('click', closeCart);
  cartBackdrop?.addEventListener('click', closeCart);

  // Add to cart from modal or card
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (!addBtn) return;

    const productId = addBtn.dataset.addToCart;
    const card = document.querySelector(`[data-product-id="${productId}"]`);
    if (!card) return;

    const item = {
      id:       productId,
      name:     card.dataset.name,
      price:    card.dataset.price,
      src:      card.querySelector('.product-card__img')?.src || '',
      quantity: 1,
    };

    // Check if already in cart
    const existing = cartItems.find(i => i.id === productId);
    if (existing) {
      existing.quantity++;
    } else {
      cartItems.push(item);
    }

    localStorage.setItem('obsidiana-cart', JSON.stringify(cartItems));
    updateCartCount();

    // Visual feedback: ripple + open cart
    animateRipple(e, addBtn);
    setTimeout(openCart, 400);
  });

  updateCartCount();
}

function renderCartItems() {
  const body = document.getElementById('cart-body');
  const totalEl = document.getElementById('cart-total-value');
  if (!body) return;

  if (cartItems.length === 0) {
    body.innerHTML = `
      <div class="cart-empty">
        <p>Your curation is empty.</p>
        <p class="cart-empty__sub">Discover our collection below.</p>
      </div>`;
  } else {
    body.innerHTML = cartItems.map(item => `
      <div class="cart-item" data-cart-item="${item.id}">
        <img class="cart-item__img" src="${item.src}" alt="${item.name}">
        <div>
          <div class="cart-item__name">${item.name}</div>
          <div class="cart-item__meta">${item.price} &times; ${item.quantity}</div>
        </div>
        <button class="cart-item__remove" data-remove-cart="${item.id}" aria-label="Remove ${item.name}">&times;</button>
      </div>
    `).join('');

    // Remove handlers
    body.querySelectorAll('[data-remove-cart]').forEach(btn => {
      btn.addEventListener('click', () => {
        cartItems = cartItems.filter(i => i.id !== btn.dataset.removeCart);
        localStorage.setItem('obsidiana-cart', JSON.stringify(cartItems));
        updateCartCount();
        renderCartItems();
      });
    });
  }

  // Total
  if (totalEl) {
    const total = cartItems.reduce((acc, item) => {
      const price = parseFloat((item.price || '').replace(/[^0-9.]/g, '')) || 0;
      return acc + price * (item.quantity || 1);
    }, 0);
    totalEl.textContent = `$${total.toLocaleString()}`;
  }
}

function updateCartCount() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  const count = cartItems.reduce((acc, i) => acc + (i.quantity || 1), 0);
  badge.textContent = count;
  badge.hidden = count === 0;
}

/* ============================================================
   9. RIPPLE BUTTONS (global)
   ============================================================ */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (btn) animateRipple(e, btn);
});

/* ============================================================
   9b. CONSULTATION MODAL
   ============================================================ */
function initConsultationModal() {
  const consultBtn     = document.getElementById('btn-request-consultation');
  const consultModal   = document.getElementById('consultation-modal');
  const consultClose   = document.getElementById('consultation-modal-close');
  const consultForm    = document.getElementById('consultation-form');
  const consultSuccess = document.getElementById('consultation-success');

  if (!consultBtn || !consultModal) return;

  function openConsult() {
    consultModal.classList.add('is-open');
    document.getElementById('modal-backdrop')?.classList.add('is-open');
    lenis.stop();
  }

  function closeConsult() {
    consultModal.classList.remove('is-open');
    document.getElementById('modal-backdrop')?.classList.remove('is-open');
    lenis.start();
  }

  consultBtn.addEventListener('click', openConsult);
  consultClose?.addEventListener('click', closeConsult);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && consultModal.classList.contains('is-open')) closeConsult();
  });

  consultForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (consultSuccess) {
      consultForm.style.display = 'none';
      consultSuccess.style.display = 'flex';
    }
    setTimeout(() => {
      closeConsult();
      if (consultForm) consultForm.style.display = '';
      if (consultSuccess) consultSuccess.style.display = 'none';
      consultForm?.reset();
    }, 3000);
  });
}

/* ============================================================
   10. TICKER TAPE
   ============================================================ */
function initTicker() {
  const ticker = document.querySelector('.ticker__inner');
  if (!ticker) return;
  // Duplicate content for seamless loop
  ticker.innerHTML += ticker.innerHTML;
}

/* ============================================================
   11. NAVBAR SCROLL BEHAVIOR
   ============================================================ */
function initNavbar() {
  const nav = document.getElementById('site-nav');
  if (!nav) return;

  lenis.on('scroll', throttle(({ scroll }) => {
    if (scroll > 80) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }
  }, 100));
}

/* ============================================================
   12. NEWSLETTER FORM
   ============================================================ */
function initNewsletter() {
  const form = document.getElementById('newsletter-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input[type="email"]');
    const msg   = form.querySelector('.newsletter__msg');
    if (!input || !input.value) return;

    if (msg) {
      msg.textContent = 'Thank you — your invitation is secured.';
      msg.classList.add('is-visible');
    }
    input.value = '';
    setTimeout(() => {
      if (msg) msg.classList.remove('is-visible');
    }, 4000);
  });
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initHeroReveal();
  initKineticGallery();
  initCatalogue();
  initTiltEffect();
  initModals();
  initCart();
  initTicker();
  initNavbar();
  initNewsletter();
  initConsultationModal();
});
