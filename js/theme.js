/**
 * Theme management
 */

window.TodoApp.theme = {
  /**
   * Initialize theme with system preference detection
   */
  init() {
    // Check if user has a saved preference
    const savedTheme = window.TodoApp.storage.loadTheme();
    
    if (savedTheme !== null) {
      // Use saved preference
      window.TodoApp.isDarkMode = savedTheme;
    } else {
      // Use system preference
      window.TodoApp.isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
      window.TodoApp.storage.saveTheme(window.TodoApp.isDarkMode);
    }
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      // Only auto-switch if user hasn't manually set a preference recently
      const lastManualChange = localStorage.getItem('theme-manual-timestamp');
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      
      if (!lastManualChange || parseInt(lastManualChange) < oneHourAgo) {
        window.TodoApp.isDarkMode = e.matches;
        this.applyTheme();
        window.TodoApp.storage.saveTheme(window.TodoApp.isDarkMode);
        window.TodoApp.utils.showToast(
          `Switched to ${e.matches ? 'dark' : 'light'} mode (system preference)`, 
          'info'
        );
      }
    });
    
    this.applyTheme();
    this.bindToggleButton();
  },

  /**
   * Apply theme with smooth transitions
   */
  applyTheme() {
    const body = document.getElementById('app-body');
    const themeBtn = document.getElementById('theme-toggle');
    
    // Add transition class temporarily
    body.style.transition = 'background-color 0.3s ease, color 0.3s ease';
    
    if (window.TodoApp.isDarkMode) {
      body.classList.remove('bg-gray-100', 'text-gray-900');
      body.classList.add('bg-gray-900', 'text-white');
      if (themeBtn) themeBtn.innerHTML = '<i class="fas fa-moon" aria-hidden="true"></i>';
    } else {
      body.classList.remove('bg-gray-900', 'text-white');
      body.classList.add('bg-gray-100', 'text-gray-900');
      if (themeBtn) themeBtn.innerHTML = '<i class="fas fa-sun" aria-hidden="true"></i>';
    }
    
    // Remove transition after animation
    setTimeout(() => {
      body.style.transition = '';
    }, 300);
  },

  /**
   * Toggle theme manually
   */
  toggle() {
    window.TodoApp.isDarkMode = !window.TodoApp.isDarkMode;
    this.applyTheme();
    window.TodoApp.storage.saveTheme(window.TodoApp.isDarkMode);
    
    // Record manual change to prevent auto-switching for 1 hour
    localStorage.setItem('theme-manual-timestamp', Date.now().toString());
    
    window.TodoApp.utils.showToast(
      `Switched to ${window.TodoApp.isDarkMode ? 'dark' : 'light'} mode`, 
      'success'
    );
  },

  /**
   * Bind theme toggle button
   */
  bindToggleButton() {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.onclick = () => this.toggle();
    }
  }
};

// Make theme globally available for backward compatibility
window.theme = window.TodoApp.theme;
