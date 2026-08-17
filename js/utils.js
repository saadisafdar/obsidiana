/* ============================================================
   OBSIDIANA — UTILITY FUNCTIONS
   debounce, throttle, FLIP, clamp, DOM helpers
   ============================================================ */

/**
 * Debounce: delays fn execution until after `wait` ms of inactivity.
 * @param {Function} fn
 * @param {number} wait - milliseconds
 * @returns {Function}
 */
export function debounce(fn, wait = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

/**
 * Throttle: limits fn to once per `limit` ms.
 * @param {Function} fn
 * @param {number} limit - milliseconds
 * @returns {Function}
 */
export function throttle(fn, limit = 100) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      fn.apply(this, args);
      inThrottle = true;
      setTimeout(() => { inThrottle = false; }, limit);
    }
  };
}

/**
 * Clamp: constrains a value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation.
 * @param {number} start
 * @param {number} end
 * @param {number} factor - 0..1
 * @returns {number}
 */
export function lerp(start, end, factor) {
  return start + (end - start) * factor;
}

/**
 * Map a value from one range to another.
 * @param {number} value
 * @param {number} inMin
 * @param {number} inMax
 * @param {number} outMin
 * @param {number} outMax
 * @returns {number}
 */
export function mapRange(value, inMin, inMax, outMin, outMax) {
  return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
}

/**
 * FLIP animation helper.
 * Records element positions, executes the change, then animates from old -> new.
 * @param {NodeList|Array} elements
 * @param {Function} change - DOM mutation to perform
 * @param {number} duration - ms
 */
export function flip(elements, change, duration = 500) {
  // First: record positions
  const first = [...elements].map(el => el.getBoundingClientRect());

  // Execute DOM change
  change();

  // Last: record new positions
  const last = [...elements].map(el => el.getBoundingClientRect());

  // Invert + Play
  elements.forEach((el, i) => {
    const dx = first[i].left - last[i].left;
    const dy = first[i].top  - last[i].top;
    const dw = first[i].width  / last[i].width;
    const dh = first[i].height / last[i].height;

    if (dx === 0 && dy === 0 && dw === 1 && dh === 1) return;

    el.style.transform = `translate(${dx}px, ${dy}px) scale(${dw}, ${dh})`;
    el.style.transition = 'none';
    // Force paint
    el.getBoundingClientRect();
    el.style.transform = '';
    el.style.transition = `transform ${duration}ms cubic-bezier(0.25, 1, 0.5, 1)`;
  });
}

/**
 * Delegate events to matching child elements.
 * @param {Element} parent
 * @param {string} eventType
 * @param {string} selector
 * @param {Function} handler
 */
export function delegate(parent, eventType, selector, handler) {
  parent.addEventListener(eventType, (e) => {
    const target = e.target.closest(selector);
    if (target && parent.contains(target)) {
      handler(e, target);
    }
  });
}

/**
 * Trap keyboard focus within an element (for modals/drawers).
 * @param {Element} container
 * @returns {Function} - call to remove listener
 */
export function trapFocus(container) {
  const focusableSelectors = [
    'a[href]', 'button:not([disabled])', 'input:not([disabled])',
    'textarea:not([disabled])', 'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');

  const focusable = [...container.querySelectorAll(focusableSelectors)];
  if (!focusable.length) return () => {};
  const first = focusable[0];
  const last  = focusable[focusable.length - 1];

  function handler(e) {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  container.addEventListener('keydown', handler);
  first.focus();
  return () => container.removeEventListener('keydown', handler);
}

/**
 * Animate ripple effect on a button.
 * @param {MouseEvent} e
 * @param {Element} btn
 */
export function animateRipple(e, btn) {
  const rect = btn.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  btn.style.setProperty('--ripple-x', `${x}px`);
  btn.style.setProperty('--ripple-y', `${y}px`);
  btn.classList.remove('ripple-active');
  void btn.offsetWidth; // Force reflow
  btn.classList.add('ripple-active');
  btn.addEventListener('animationend', () => btn.classList.remove('ripple-active'), { once: true });
}

/**
 * Observe elements for intersection and apply 'is-visible' class.
 * @param {string} selector - CSS selector for elements to observe
 * @param {object} options - IntersectionObserver options
 */
export function observeReveal(selector, options = {}) {
  const opts = {
    root: null,
    rootMargin: '0px 0px 50px 0px',
    threshold: 0.01,
    ...options
  };

  const elements = document.querySelectorAll(selector);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, opts);

  elements.forEach(el => observer.observe(el));
  return observer;
}

/**
 * Format a price as currency string.
 * @param {number} value
 * @param {string} currency
 * @returns {string}
 */
export function formatPrice(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
