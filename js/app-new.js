/**
 * Main application initialization with multi-section support
 */

// Global error handler
window.addEventListener('error', (event) => {
  console.error('Application error:', event.error);
  if (window.utils && window.utils.showToast) {
    window.utils.showToast(
      'An unexpected error occurred. Please refresh the page.', 
      'error', 
      5000
    );
  }
});

// Unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  if (window.utils && window.utils.showToast) {
    window.utils.showToast(
      'A background error occurred. The app may not function correctly.', 
      'warning', 
      5000
    );
  }
});

// Service Worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then((registration) => {
        console.log('Service Worker registered successfully:', registration.scope);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              if (window.utils && window.utils.showToast) {
                window.utils.showToast(
                  'App updated! Refresh to get the latest version.', 
                  'info', 
                  8000
                );
              }
            }
          });
        });
      })
      .catch((error) => {
        console.log('Service Worker registration failed:', error);
      });
  });
}

// Application initialization
class TodoProApp {
  constructor() {
    this.isInitialized = false;
    this.modules = {};
  }

  async init() {
    if (this.isInitialized) return;

    try {
      console.log('Initializing TodoPro application...');

      // Wait for all modules to be available
      await this.waitForModules();

      // Initialize core modules
      this.initializeCoreModules();

      // Initialize task-specific modules
      this.initializeTaskModules();

      // Bind global events
      this.bindGlobalEvents();

      // Initialize keyboard shortcuts
      this.initializeKeyboardShortcuts();

      // Storage quota monitoring
      this.monitorStorageQuota();

      // Initial data load and render
      this.loadInitialData();

      this.isInitialized = true;
      console.log('TodoPro application initialized successfully!');
      
      if (window.utils && window.utils.showToast) {
        window.utils.showToast('Welcome to TodoPro!', 'success', 2000);
      }

    } catch (error) {
      this.handleInitializationError(error);
    }
  }

  async waitForModules() {
    const requiredModules = [
      'utils', 'storage', 'theme', 'navigation', 'dashboard'
    ];

    const checkModules = () => {
      return requiredModules.every(module => window[module]);
    };

    if (!checkModules()) {
      await new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          if (checkModules()) {
            clearInterval(checkInterval);
            resolve();
          }
        }, 50);
        
        // Timeout after 5 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          resolve();
        }, 5000);
      });
    }
  }

  initializeCoreModules() {
    // Initialize theme system
    if (window.theme && window.theme.init) {
      window.theme.init();
    }

    // Initialize integrations (GA, Sentry, Push) early
    if (window.integrations && window.integrations.init) {
      try { window.integrations.init(); } catch (e) { console.warn('Integrations init failed', e); }
    }

    // Initialize storage
    if (window.storage) {
      this.modules.storage = window.storage;
    }

    // Initialize utilities
    if (window.utils) {
      this.modules.utils = window.utils;
    }

    // Initialize navigation (already auto-initialized)
    if (window.navigation) {
      this.modules.navigation = window.navigation;
    }

    // Initialize dashboard
    if (window.dashboard) {
      this.modules.dashboard = window.dashboard;
    }
  }

  initializeTaskModules() {
    // Initialize task manager if available
    if (window.taskManager) {
      this.modules.taskManager = window.taskManager;
      
      // Load tasks from storage
      const savedTasks = this.modules.storage?.loadTodos() || [];
      if (savedTasks.length > 0 && window.taskManager.loadTasks) {
        window.taskManager.loadTasks(savedTasks);
      }
    }

    // Initialize filters if available
    if (window.filters && window.filters.init) {
      window.filters.init();
      this.modules.filters = window.filters;
    }

    // Initialize drag and drop if available
    if (window.dragDrop && window.dragDrop.init) {
      window.dragDrop.init();
      this.modules.dragDrop = window.dragDrop;
    }

    // Initialize export functionality if available
    if (window.exportManager && window.exportManager.init) {
      window.exportManager.init();
      this.modules.exportManager = window.exportManager;
    }

    // Initialize modal if available
    if (window.modal && window.modal.init) {
      window.modal.init();
      this.modules.modal = window.modal;
    }
  }

  bindGlobalEvents() {
    // Settings buttons in settings section
    const settingsTheme = document.getElementById('settings-theme');
    const settingsExport = document.getElementById('settings-export');
    const settingsImport = document.getElementById('settings-import');

    if (settingsTheme) {
      settingsTheme.addEventListener('click', () => {
        if (window.theme && window.theme.toggle) {
          window.theme.toggle();
        }
      });
    }

    if (settingsExport) {
      settingsExport.addEventListener('click', () => {
        if (window.exportManager && window.exportManager.exportJSON) {
          window.exportManager.exportJSON();
        }
      });
    }

    if (settingsImport) {
      settingsImport.addEventListener('click', () => {
        if (window.exportManager && window.exportManager.importJSON) {
          window.exportManager.importJSON();
        }
      });
    }

    // Mobile add button
    const mobileAdd = document.getElementById('mobile-add');
    if (mobileAdd) {
      mobileAdd.addEventListener('click', () => {
        if (window.navigation) {
          window.navigation.navigateTo('tasks');
          setTimeout(() => {
            const todoInput = document.getElementById('todo-input');
            if (todoInput) {
              todoInput.focus();
            }
          }, 100);
        }
      });
    }

    // Task-specific events (for tasks section)
    this.bindTaskEvents();
  }

  bindTaskEvents() {
    // Add task button
    const addBtn = document.getElementById('add-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        console.log('Create Task button clicked');
        if (window.modal && window.modal.show) {
          window.modal.show();
        } else {
          // Fallback: simple add functionality
          this.handleSimpleTaskAdd();
        }
      });
    }

    // Task input enter key
    const todoInput = document.getElementById('todo-input');
    if (todoInput) {
      todoInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && todoInput.value.trim()) {
          this.handleSimpleTaskAdd();
        }
      });

      // Search functionality
      todoInput.addEventListener('input', (e) => {
        if (window.filters && window.filters.searchTasks) {
          window.filters.searchTasks(e.target.value);
        }
      });
    }

    // Clear completed button
    const clearCompleted = document.getElementById('clear-completed');
    if (clearCompleted) {
      clearCompleted.addEventListener('click', () => {
        if (window.taskManager && window.taskManager.clearCompleted) {
          window.taskManager.clearCompleted();
        }
      });
    }

    // Bulk actions button
    const bulkActions = document.getElementById('bulk-actions');
    if (bulkActions) {
      bulkActions.addEventListener('click', () => {
        if (window.filters && window.filters.handleBulkActions) {
          window.filters.handleBulkActions();
        }
      });
    }

    // Filter buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.filters && window.filters.applyFilter) {
          const filter = btn.getAttribute('data-filter');
          window.filters.applyFilter(filter);
        }
      });
    });

    // Sort select
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        if (window.filters && window.filters.applySorting) {
          window.filters.applySorting(e.target.value);
        }
      });
    }
  }

  handleSimpleTaskAdd() {
    const todoInput = document.getElementById('todo-input');
    if (!todoInput || !todoInput.value.trim()) return;

    const taskText = todoInput.value.trim();
    
    if (window.taskManager && window.taskManager.addTask) {
      window.taskManager.addTask({
        text: taskText,
        priority: 'medium',
        category: 'general',
        created: new Date().toISOString()
      });
    } else {
      // Fallback: create simple task display
      this.createSimpleTask(taskText);
    }

    todoInput.value = '';
    
    if (window.utils && window.utils.showToast) {
      window.utils.showToast('Task added successfully!', 'success');
    }
  }

  createSimpleTask(text) {
    const todoList = document.getElementById('todo-list');
    if (!todoList) return;

    const taskElement = document.createElement('li');
    taskElement.className = 'task-item bg-gray-800 p-4 hover:bg-gray-750 transition-colors';
    taskElement.innerHTML = `
      <div class="flex items-center gap-3">
        <input type="checkbox" class="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500">
        <span class="flex-1 text-white">${window.utils?.escapeHtml(text) || text}</span>
        <button class="text-red-400 hover:text-red-300 delete-task" title="Delete task">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `;

    // Add delete functionality
    const deleteBtn = taskElement.querySelector('.delete-task');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        taskElement.remove();
        if (window.utils && window.utils.showToast) {
          window.utils.showToast('Task deleted', 'info');
        }
      });
    }

    // Add completion functionality
    const checkbox = taskElement.querySelector('input[type="checkbox"]');
    const textSpan = taskElement.querySelector('span');
    if (checkbox && textSpan) {
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          textSpan.classList.add('line-through', 'text-gray-400');
          taskElement.classList.add('opacity-75');
        } else {
          textSpan.classList.remove('line-through', 'text-gray-400');
          taskElement.classList.remove('opacity-75');
        }
      });
    }

    todoList.appendChild(taskElement);
  }

  initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Global shortcuts
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'n':
            e.preventDefault();
            if (window.modal && window.modal.show) {
              window.modal.show();
            } else {
              // Navigate to tasks and focus input
              if (window.navigation) {
                window.navigation.navigateTo('tasks');
                setTimeout(() => {
                  const todoInput = document.getElementById('todo-input');
                  if (todoInput) todoInput.focus();
                }, 100);
              }
            }
            if (window.utils && window.utils.showToast) {
              window.utils.showToast('New task shortcut activated', 'info', 1000);
            }
            break;
          case 'e':
            e.preventDefault();
            if (window.exportManager && window.exportManager.exportJSON) {
              window.exportManager.exportJSON();
            }
            break;
          case '/':
            e.preventDefault();
            const todoInput = document.getElementById('todo-input');
            if (todoInput) {
              if (window.navigation) {
                window.navigation.navigateTo('tasks');
              }
              setTimeout(() => {
                todoInput.focus();
                if (window.utils && window.utils.showToast) {
                  window.utils.showToast('Search field focused', 'info', 1000);
                }
              }, 100);
            }
            break;
          case '?':
            e.preventDefault();
            if (window.utils && window.utils.showKeyboardHelp) {
              window.utils.showKeyboardHelp();
            }
            break;
          case 'd':
            e.preventDefault();
            if (window.navigation) {
              window.navigation.navigateTo('dashboard');
            }
            break;
          case 't':
            e.preventDefault();
            if (window.navigation) {
              window.navigation.navigateTo('tasks');
            }
            break;
        }
      }
      
      if (e.key === 'Escape') {
        if (window.modal && window.modal.hide) {
          window.modal.hide();
        }
        if (window.navigation && window.navigation.isSidebarOpen() && window.innerWidth < 1024) {
          window.navigation.closeSidebar();
        }
      }
    });
  }

  monitorStorageQuota() {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      navigator.storage.estimate().then((estimate) => {
        const usagePercentage = (estimate.usage / estimate.quota) * 100;
        if (usagePercentage > 80) {
          if (window.utils && window.utils.showToast) {
            window.utils.showToast(
              'Storage is getting full. Consider exporting your tasks.', 
              'warning', 
              5000
            );
          }
        }
      });
    }
  }

  loadInitialData() {
    // Load tasks if task manager is available
    if (window.taskManager && this.modules.storage) {
      const savedTasks = this.modules.storage.loadTodos();
      if (savedTasks && savedTasks.length > 0) {
        if (window.taskManager.loadTasks) {
          window.taskManager.loadTasks(savedTasks);
        }
        if (window.taskManager.render) {
          window.taskManager.render();
        }
      }
    }

    // Initialize dashboard with current data
    if (window.dashboard && window.dashboard.init) {
      window.dashboard.init();
    }

    // Set up periodic data sync
    this.setupPeriodicSync();
  }

  setupPeriodicSync() {
    // Clear any existing intervals
    this.clearPeriodicSync();

    // Update dashboard stats every 30 seconds
    this.dashboardInterval = setInterval(() => {
      if (window.dashboard && window.dashboard.refresh) {
        window.dashboard.refresh();
      }
    }, 30000);

    // Auto-save every 5 minutes
    this.autoSaveInterval = setInterval(() => {
      if (window.taskManager && window.storage && window.taskManager.getTasks) {
        const tasks = window.taskManager.getTasks();
        window.storage.saveTodos(tasks);
      }
    }, 300000); // 5 minutes
  }

  clearPeriodicSync() {
    if (this.dashboardInterval) {
      clearInterval(this.dashboardInterval);
      this.dashboardInterval = null;
    }
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }
  }

  handleInitializationError(error) {
    console.error('Failed to initialize application:', error);
    
    document.body.innerHTML = `
      <div class="min-h-screen flex items-center justify-center bg-red-50 dark:bg-red-900">
        <div class="text-center p-8 max-w-md">
          <div class="text-6xl mb-4">⚠️</div>
          <h1 class="text-2xl font-bold text-red-600 dark:text-red-400 mb-4">Application Error</h1>
          <p class="text-gray-700 dark:text-gray-300 mb-6">
            Failed to initialize TodoPro. This might be due to a network issue or corrupted data.
          </p>
          <div class="space-y-3">
            <button onclick="location.reload()" 
                    class="w-full bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition">
              Refresh Page
            </button>
            <button onclick="localStorage.clear(); location.reload()" 
                    class="w-full bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition">
              Clear Data & Refresh
            </button>
          </div>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-4">
            Error: ${error.message}
          </p>
        </div>
      </div>
    `;
  }

  // Public API
  getModule(name) {
    return this.modules[name];
  }

  isReady() {
    return this.isInitialized;
  }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.TodoProApp = new TodoProApp();
  window.TodoProApp.init();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (window.TodoProApp && window.TodoProApp.clearPeriodicSync) {
    window.TodoProApp.clearPeriodicSync();
  }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TodoProApp;
}

// Auth modal logic
(function(){
  const modal = document.getElementById('auth-modal');
  const form = document.getElementById('auth-form');
  const emailInput = document.getElementById('auth-email');
  const passwordInput = document.getElementById('auth-password');
  const signInBtn = document.getElementById('sign-in-btn');
  const signUpBtn = document.getElementById('sign-up-btn');
  const closeBtn = document.getElementById('close-auth-modal');
  const errorDiv = document.getElementById('auth-error');

  function showModal() {
    modal.classList.remove('hidden');
    errorDiv.textContent = '';
    emailInput.value = '';
    passwordInput.value = '';
  }
  function hideModal() {
    modal.classList.add('hidden');
    errorDiv.textContent = '';
  }

  window.showAuthModal = showModal;
  window.hideAuthModal = hideModal;

  if (form) {
    form.addEventListener('submit', async function(e) {
      e.preventDefault();
      errorDiv.textContent = '';
      signInBtn.disabled = true;
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      try {
        const { error } = await window.supabaseClient.signIn(email, password);
        if (error) throw error;
        hideModal();
        window.utils?.showToast('Signed in!', 'success');
      } catch (err) {
        errorDiv.textContent = err.message || 'Sign in failed';
      } finally {
        signInBtn.disabled = false;
      }
    });
  }
    e.preventDefault();
    errorDiv.textContent = '';
    signInBtn.disabled = true;
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    try {
      const { error } = await window.supabaseClient.signIn(email, password);
      if (error) throw error;
      hideModal();
      window.utils?.showToast('Signed in!', 'success');
    } catch (err) {
      errorDiv.textContent = err.message || 'Sign in failed';
    } finally {
      signInBtn.disabled = false;
    }
  });

  signUpBtn.addEventListener('click', async function() {
    errorDiv.textContent = '';
    signUpBtn.disabled = true;
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    try {
      const { error } = await window.supabaseClient.signUp(email, password);
      if (error) throw error;
      hideModal();
      window.utils?.showToast('Account created! Check your email to confirm.', 'success');
    } catch (err) {
      errorDiv.textContent = err.message || 'Sign up failed';
    } finally {
      signUpBtn.disabled = false;
    }
  });

  closeBtn.addEventListener('click', hideModal);

  // Show modal if not logged in
  document.addEventListener('DOMContentLoaded', function() {
    if (!window.supabaseClient.user) {
      showModal();
    }
  });

  // Listen for login/logout events
  window.onSupabaseLogin = function(user) {
    hideModal();
    window.utils?.showToast('Logged in!', 'success');
  };
  window.onSupabaseLogout = function() {
    showModal();
    window.utils?.showToast('Logged out!', 'info');
  };

  // Migrate local data to Supabase on login
  window.onSupabaseLogin = async function(user) {
    window.hideAuthModal?.();
    // Migrate tasks
    if (window.taskManager && window.taskManager.tasks?.length) {
      const localTasks = window.taskManager.tasks.filter(t => !t.user_id);
      if (localTasks.length) {
        try {
          await window.supabaseClient.supabase.from('tasks').upsert(
            localTasks.map(t => ({ ...t, user_id: user.id })),
            { onConflict: ['id'] }
          );
          window.utils?.showToast('Local tasks synced to cloud!', 'success');
        } catch (e) {
          window.utils?.showToast('Failed to sync local tasks', 'error');
        }
      }
    }
    // Migrate categories
    if (window.categoriesManager && window.categoriesManager.categories?.length) {
      const localCats = window.categoriesManager.categories.filter(c => !c.user_id);
      if (localCats.length) {
        try {
          await window.supabaseClient.supabase.from('categories').upsert(
            localCats.map(c => ({ ...c, user_id: user.id })),
            { onConflict: ['id'] }
          );
          window.utils?.showToast('Local categories synced to cloud!', 'success');
        } catch (e) {
          window.utils?.showToast('Failed to sync local categories', 'error');
        }
      }
    }
    // Migrate reminders
    if (window.remindersManager && window.remindersManager.reminders?.length) {
      const localRems = window.remindersManager.reminders.filter(r => !r.user_id);
      if (localRems.length) {
        try {
          await window.supabaseClient.supabase.from('reminders').upsert(
            localRems.map(r => ({ ...r, user_id: user.id })),
            { onConflict: ['id'] }
          );
          window.utils?.showToast('Local reminders synced to cloud!', 'success');
        } catch (e) {
          window.utils?.showToast('Failed to sync local reminders', 'error');
        }
      }
    }
  };
})();

// Offline support: fallback to localStorage if Supabase unavailable
window.addEventListener('online', () => {
  window.utils?.showToast('Back online!', 'info');
  // Optionally re-sync data
});
window.addEventListener('offline', () => {
  window.utils?.showToast('You are offline. Changes will be saved locally.', 'warning');
});

// UI polish: ensure all sections are accessible, add missing pages if needed
// Example: show toast if navigation to missing section
window.navigation = window.navigation || {};
window.navigation.showSection = function(section) {
  const el = document.getElementById(section);
  if (!el) {
    window.utils?.showToast('Section not found: ' + section, 'error');
    return;
  }
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
};
