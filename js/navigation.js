/**
 * Navigation and Section Management
 * Handles sidebar navigation, section switching, and mobile responsive behavior
 */

class NavigationManager {
  constructor() {
    this.currentSection = 'dashboard';
    this.isMobile = window.innerWidth < 1024;
    this.isSidebarOpen = false;
    
    this.initializeElements();
    this.bindEvents();
    this.handleResize();
  }

  initializeElements() {
    // Navigation elements
    this.sidebar = document.getElementById('sidebar');
    this.sidebarOpenBtn = document.getElementById('sidebar-open');
    this.sidebarCloseBtn = document.getElementById('sidebar-close');
    this.mobileOverlay = document.getElementById('mobile-overlay');
    this.pageTitle = document.getElementById('page-title');
    
    // Navigation links
    this.navLinks = document.querySelectorAll('.nav-link');
    this.sections = document.querySelectorAll('.section');
    
    // Add accessibility attributes
    this.addAccessibilityAttributes();
  }

  addAccessibilityAttributes() {
    // Add ARIA labels and titles for accessibility
    if (this.sidebarOpenBtn) {
      this.sidebarOpenBtn.setAttribute('aria-label', 'Open navigation menu');
      this.sidebarOpenBtn.setAttribute('title', 'Open menu');
    }
    
    if (this.sidebarCloseBtn) {
      this.sidebarCloseBtn.setAttribute('aria-label', 'Close navigation menu');
      this.sidebarCloseBtn.setAttribute('title', 'Close menu');
    }
    
    const mobileAdd = document.getElementById('mobile-add');
    if (mobileAdd) {
      mobileAdd.setAttribute('aria-label', 'Add new task');
      mobileAdd.setAttribute('title', 'Add task');
    }
    
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.setAttribute('aria-label', 'Sort tasks');
      sortSelect.setAttribute('title', 'Sort options');
    }
    
    // Add role and aria-expanded to sidebar
    if (this.sidebar) {
      this.sidebar.setAttribute('role', 'navigation');
      this.sidebar.setAttribute('aria-label', 'Main navigation');
    }
  }

  bindEvents() {
    // Sidebar toggle events
    if (this.sidebarOpenBtn) {
      this.sidebarOpenBtn.addEventListener('click', () => this.openSidebar());
    }
    
    if (this.sidebarCloseBtn) {
      this.sidebarCloseBtn.addEventListener('click', () => this.closeSidebar());
    }
    
    if (this.mobileOverlay) {
      this.mobileOverlay.addEventListener('click', () => this.closeSidebar());
    }
    
    // Navigation link events
    this.navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = link.getAttribute('data-section');
        this.switchSection(sectionId);
        
        // Close sidebar on mobile after navigation
        if (this.isMobile) {
          this.closeSidebar();
        }
      });
    });
    
    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isSidebarOpen && this.isMobile) {
        this.closeSidebar();
      }
    });
    
    // Window resize handling
    window.addEventListener('resize', () => this.handleResize());
    
    // Hash change handling for deep linking
    window.addEventListener('hashchange', () => this.handleHashChange());
    
    // Handle initial hash
    this.handleHashChange();
  }

  openSidebar() {
    this.isSidebarOpen = true;
    document.body.classList.add('sidebar-open');
    
    if (this.sidebar) {
      this.sidebar.setAttribute('aria-expanded', 'true');
    }
    
    // Focus management for accessibility
    const firstLink = this.sidebar?.querySelector('.nav-link');
    if (firstLink) {
      firstLink.focus();
    }
  }

  closeSidebar() {
    this.isSidebarOpen = false;
    document.body.classList.remove('sidebar-open');
    
    if (this.sidebar) {
      this.sidebar.setAttribute('aria-expanded', 'false');
    }
    
    // Return focus to menu button
    if (this.sidebarOpenBtn) {
      this.sidebarOpenBtn.focus();
    }
  }

  switchSection(sectionId) {
    if (!sectionId || sectionId === this.currentSection) return;
    
    // Hide current section
    const currentSectionEl = document.getElementById(this.currentSection);
    if (currentSectionEl) {
      currentSectionEl.classList.remove('active');
    }
    
    // Show new section
    const newSectionEl = document.getElementById(sectionId);
    if (newSectionEl) {
      newSectionEl.classList.add('active');
      
      // Add fade-in animation
      newSectionEl.classList.remove('fade-in');
      setTimeout(() => newSectionEl.classList.add('fade-in'), 10);
    }
    
    // Update navigation state
    this.updateNavigationState(sectionId);
    
    // Update current section
    this.currentSection = sectionId;
    
    // Update page title
    this.updatePageTitle(sectionId);
    
    // Update URL hash without triggering hashchange
    history.replaceState(null, null, `#${sectionId}`);
    
    // Trigger section-specific initialization
    this.initializeSection(sectionId);
    
    // Show toast notification
    if (window.utils && window.utils.showToast) {
      const sectionName = sectionId.charAt(0).toUpperCase() + sectionId.slice(1);
      window.utils.showToast(`Switched to ${sectionName}`, 'info');
    }
  }

  updateNavigationState(sectionId) {
    // Update active navigation link and parent nav-item
    this.navLinks.forEach(link => {
      const linkSectionId = link.getAttribute('data-section');
      const parentNavItem = link.closest('.nav-item');
      
      if (linkSectionId === sectionId) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
        if (parentNavItem) {
          parentNavItem.classList.add('active');
        }
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
        if (parentNavItem) {
          parentNavItem.classList.remove('active');
        }
      }
    });
  }

  updatePageTitle(sectionId) {
    const sectionNames = {
      dashboard: 'Dashboard',
      tasks: 'Tasks',
      analytics: 'Analytics',
      categories: 'Categories',
      calendar: 'Calendar',
      reminders: 'Reminders',
      subtasks: 'Subtasks',
      archives: 'Archives',
      goals: 'Goals',
      history: 'History',
      settings: 'Settings',
      scratchpad: 'Scratchpad',
      pomodoro: 'Pomodoro',
      inspiration: 'Inspiration',
      integrations: 'Integrations'
    };
    
    const sectionName = sectionNames[sectionId] || 'TodoPro';
    
    // Update mobile page title
    if (this.pageTitle) {
      this.pageTitle.textContent = sectionName;
    }
    
    // Update document title
    document.title = `${sectionName} - TodoPro`;
  }

  handleResize() {
    const wasMobile = this.isMobile;
    this.isMobile = window.innerWidth < 1024;
    
    // Close sidebar when switching to mobile
    if (!wasMobile && this.isMobile && this.isSidebarOpen) {
      this.closeSidebar();
    }
    
    // Auto-close sidebar overlay on desktop
    if (wasMobile && !this.isMobile) {
      this.closeSidebar();
    }
  }

  handleHashChange() {
    const hash = window.location.hash.slice(1); // Remove #
    if (hash && hash !== this.currentSection) {
      // Validate that the section exists
      const sectionEl = document.getElementById(hash);
      if (sectionEl && sectionEl.classList.contains('section')) {
        this.switchSection(hash);
      }
    } else if (!hash) {
      // Default to dashboard if no hash
      this.switchSection('dashboard');
    }
  }

  initializeSection(sectionId) {
    // Lazy load section-specific functionality
    switch (sectionId) {
      case 'dashboard':
        if (window.dashboard && window.dashboard.init) {
          window.dashboard.init();
        }
        break;
      case 'tasks':
        if (window.taskManager && window.taskManager.init) {
          window.taskManager.init();
        }
        break;
      case 'analytics':
        this.loadAnalytics();
        break;
      case 'categories':
        if (window.categoriesManager && window.categoriesManager.init) {
          window.categoriesManager.init();
        }
        break;
      case 'calendar':
        if (window.calendarManager && window.calendarManager.init) {
          window.calendarManager.init();
        }
        break;
      case 'reminders':
        if (window.remindersManager && window.remindersManager.init) {
          window.remindersManager.init();
        }
        break;
      case 'subtasks':
        if (window.subtasksManager && window.subtasksManager.init) {
          window.subtasksManager.init();
        }
        break;
      case 'archives':
        if (window.archivesManager && window.archivesManager.init) {
          window.archivesManager.init();
        }
        break;
      case 'goals':
        if (window.goalsManager && window.goalsManager.init) {
          window.goalsManager.init();
        }
        break;
      case 'history':
        if (window.historyManager && window.historyManager.init) {
          window.historyManager.init();
        }
        break;
      case 'pomodoro':
        this.initPomodoro();
        break;
      case 'scratchpad':
        this.loadScratchpad();
        break;
      case 'inspiration':
        this.loadInspiration();
        break;
      // Add other section initializations as needed
    }
  }

  loadAnalytics() {
    // Check if analytics is already loaded
    if (window.analytics && window.analytics.init) {
      window.analytics.init();
      return;
    }

    // Check if script is already being loaded
    if (document.querySelector('script[src="js/analytics.js"]')) {
      return;
    }

    // Fallback: load analytics script dynamically
    const script = document.createElement('script');
    script.src = 'js/analytics.js';
    script.onload = () => {
      if (window.analytics && window.analytics.init) {
        window.analytics.init();
      }
    };
    document.head.appendChild(script);
  }

  initPomodoro() {
    // Simple Pomodoro timer initialization
    const startBtn = document.getElementById('timer-start');
    const pauseBtn = document.getElementById('timer-pause');
    const resetBtn = document.getElementById('timer-reset');
    const display = document.getElementById('timer-display');
    
    if (!startBtn || !pauseBtn || !resetBtn || !display) return;
    
    let timeLeft = 25 * 60; // 25 minutes in seconds
    let timerId = null;
    let isRunning = false;
    
    const updateDisplay = () => {
      const minutes = Math.floor(timeLeft / 60);
      const seconds = timeLeft % 60;
      display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };
    
    const start = () => {
      if (!isRunning) {
        isRunning = true;
        timerId = setInterval(() => {
          timeLeft--;
          updateDisplay();
          
          if (timeLeft <= 0) {
            pause();
            if (window.utils && window.utils.showToast) {
              window.utils.showToast('Pomodoro completed!', 'success');
            }
            // Play notification sound if available
            this.playNotificationSound();
          }
        }, 1000);
      }
    };
    
    const pause = () => {
      isRunning = false;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };
    
    const reset = () => {
      pause();
      timeLeft = 25 * 60;
      updateDisplay();
    };
    
    // Remove existing event listeners to prevent duplicates
    startBtn.removeEventListener('click', start);
    pauseBtn.removeEventListener('click', pause);
    resetBtn.removeEventListener('click', reset);
    
    // Add event listeners
    startBtn.addEventListener('click', start);
    pauseBtn.addEventListener('click', pause);
    resetBtn.addEventListener('click', reset);
    
    // Initialize display
    updateDisplay();
  }

  loadScratchpad() {
    const scratchpadContent = document.getElementById('scratchpad-content');
    if (!scratchpadContent) return;
    
    // Load saved content
    const savedContent = localStorage.getItem('scratchpad-content') || '';
    scratchpadContent.value = savedContent;
    
    // Auto-save content
    let saveTimeout;
    scratchpadContent.addEventListener('input', () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        localStorage.setItem('scratchpad-content', scratchpadContent.value);
        if (window.utils && window.utils.showToast) {
          window.utils.showToast('Scratchpad saved', 'info');
        }
      }, 1000); // Auto-save after 1 second of inactivity
    });
  }

  loadInspiration() {
    const quotes = [
      { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
      { text: "Innovation distinguishes between a leader and a follower.", author: "Steve Jobs" },
      { text: "Your limitation—it's only your imagination.", author: "Anonymous" },
      { text: "Push yourself, because no one else is going to do it for you.", author: "Anonymous" },
      { text: "Great things never come from comfort zones.", author: "Anonymous" },
      { text: "Dream it. Wish it. Do it.", author: "Anonymous" },
      { text: "Success doesn't just find you. You have to go out and get it.", author: "Anonymous" },
      { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Anonymous" },
      { text: "Dream bigger. Do bigger.", author: "Anonymous" },
      { text: "Don't stop when you're tired. Stop when you're done.", author: "Anonymous" }
    ];
    
    const quoteText = document.getElementById('quote-text');
    const quoteAuthor = document.getElementById('quote-author');
    const newQuoteBtn = document.getElementById('new-quote');
    
    if (!quoteText || !quoteAuthor || !newQuoteBtn) return;
    
    const showRandomQuote = () => {
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      quoteText.textContent = `"${randomQuote.text}"`;
      quoteAuthor.textContent = `- ${randomQuote.author}`;
    };
    
    // Remove existing event listener to prevent duplicates
    newQuoteBtn.removeEventListener('click', showRandomQuote);
    newQuoteBtn.addEventListener('click', showRandomQuote);
  }

  playNotificationSound() {
    // Create a simple notification sound using Web Audio API
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (e) {
      console.log('Audio notification not available');
    }
  }

  // Public API methods
  getCurrentSection() {
    return this.currentSection;
  }

  navigateTo(sectionId) {
    this.switchSection(sectionId);
  }

  isSidebarOpen() {
    return this.isSidebarOpen;
  }

  // Initialize floating action button
  initializeFloatingActionButton() {
    const floatingBtn = document.getElementById('floating-add-btn');
    if (floatingBtn) {
      floatingBtn.addEventListener('click', () => {
        // Show task creation modal or quick add depending on current section
        if (window.taskManager && window.taskManager.showAddTaskModal) {
          window.taskManager.showAddTaskModal();
        } else if (window.utils && window.utils.showToast) {
          window.utils.showToast('Quick add coming soon!', 'info');
        }
      });
    }
  }
}

// Initialize navigation when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.navigation = new NavigationManager();
    window.navigation.initializeFloatingActionButton();
  });
} else {
  window.navigation = new NavigationManager();
  window.navigation.initializeFloatingActionButton();
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NavigationManager;
}
