/**
 * Filters Module
 * Handles task filtering and search functionality
 */

class FiltersManager {
  constructor() {
    this.currentFilter = 'all';
    this.searchTerm = '';
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.bindEvents();
    this.isInitialized = true;
  }

  bindEvents() {
    // Search input
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value.toLowerCase();
        this.applyFilters();
      });
    }

    // Filter buttons
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentFilter = btn.dataset.filter;
        this.updateFilterButtons();
        this.applyFilters();
      });
    });
  }

  updateFilterButtons() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
      if (btn.dataset.filter === this.currentFilter) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  applyFilters() {
    if (window.taskManager) {
      window.taskManager.currentFilter = this.currentFilter;
      window.taskManager.searchTerm = this.searchTerm;
      window.taskManager.render();
    }
  }

  clearFilters() {
    this.currentFilter = 'all';
    this.searchTerm = '';
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.value = '';
    }
    this.updateFilterButtons();
    this.applyFilters();
  }
}

// Initialize filters
window.filters = new FiltersManager();
