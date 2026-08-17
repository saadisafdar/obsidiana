/* ============================================================
   OBSIDIANA — LIVE SEARCH (text search only)
   Tag/category filtering is owned by initCatalogue in main.js.
   This module ONLY handles the search input box.
   ============================================================ */

import { debounce } from './utils.js';

(function () {
  'use strict';

  const searchInput = document.getElementById('product-search');
  const filterGrid  = document.getElementById('product-grid');
  const resultCount = document.getElementById('result-count');

  if (!searchInput || !filterGrid) return;

  let activeQuery = '';

  function runSearch() {
    const query = activeQuery.toLowerCase().trim();
    const cards = [...filterGrid.querySelectorAll('[data-product-card]')];

    // If no search query, defer visibility entirely to initCatalogue
    if (!query) {
      cards.forEach(card => {
        const wrap = card.closest('.card-reveal-wrap') || card;
        delete wrap.dataset.searchHidden;
      });
      // Ask initCatalogue to re-apply its current filter
      if (typeof window.__obsidianaApplyFilter === 'function') {
        window.__obsidianaApplyFilter();
      }
      return;
    }

    let visibleCount = 0;
    cards.forEach(card => {
      const wrap     = card.closest('.card-reveal-wrap') || card;
      const name     = (card.dataset.name     || '').toLowerCase();
      const category = (card.dataset.category || '').toLowerCase();
      const desc     = (card.dataset.desc     || '').toLowerCase();
      const matches  = name.includes(query) || category.includes(query) || desc.includes(query);

      wrap.hidden = !matches;
      if (matches) visibleCount++;
    });

    if (resultCount) {
      resultCount.textContent = `${visibleCount} piece${visibleCount !== 1 ? 's' : ''}`;
    }
  }

  const debouncedSearch = debounce(runSearch, 280);

  searchInput.addEventListener('input', e => {
    activeQuery = e.target.value;
    debouncedSearch();
  });

  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      searchInput.value = '';
      activeQuery = '';
      runSearch();
    }
  });

  // NOTE: Do NOT call runSearch() on init — initCatalogue in main.js owns initial state.

})();

