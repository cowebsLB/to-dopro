/**
 * Utility functions
 */

window.TodoApp.utils = {
  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    return text.replace(/[&<>"']/g, function(c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#x27;'}[c];
    });
  },

  /**
   * Get category icon
   */
  getCategoryIcon(category) {
    const icon = window.TodoApp.constants.CATEGORIES[category] || '📝';
    return `<span class="text-xs">${icon}</span>`;
  },

  /**
   * Get priority badge HTML
   */
  getPriorityBadge(priority) {
    if (!priority) return '';
    const color = window.TodoApp.constants.PRIORITY_COLORS[priority];
    return `<span class="text-xs px-2 py-0.5 rounded-full ${color} text-white">${priority}</span>`;
  },

  /**
   * Format date for display
   */
  formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const today = new Date();
    
    // Normalize dates to avoid timezone issues
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const diffTime = targetDate - currentDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
    if (diffDays <= 7) return `${diffDays} day${diffDays === 1 ? '' : 's'}`;
    
    return date.toLocaleDateString();
  },

  /**
   * Get CSS class for due date
   */
  getDueDateClass(dueDate) {
    if (!dueDate) return '';
    
    // Normalize dates to avoid timezone issues
    const today = new Date();
    const taskDate = new Date(dueDate);
    const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const targetDate = new Date(taskDate.getFullYear(), taskDate.getMonth(), taskDate.getDate());
    
    const isOverdue = targetDate < currentDate;
    const isDueToday = targetDate.getTime() === currentDate.getTime();
    
    if (isOverdue) return 'text-red-400';
    if (isDueToday) return 'text-yellow-400';
    return 'text-gray-400';
  },

  /**
   * Get task CSS classes
   */
  getTaskClasses(todo) {
    let classes = 'bg-gray-700 rounded-lg shadow-sm border-l-4 transition-all hover:shadow-md task-item';
    
    if (todo.done) {
      classes += ' completed-task opacity-60';
    }
    
    if (todo.priority === 'High') {
      classes += ' border-red-500';
    } else if (todo.priority === 'Medium') {
      classes += ' border-yellow-500';
    } else if (todo.priority === 'Low') {
      classes += ' border-green-500';
    } else {
      classes += ' border-gray-600';
    }
    
    if (todo.dueDate && !todo.done) {
      const dueDateClass = this.getDueDateClass(todo.dueDate);
      if (dueDateClass === 'text-red-400') {
        classes += ' overdue';
      } else if (dueDateClass === 'text-yellow-400') {
        classes += ' due-today';
      }
    }
    
    return classes;
  },

  /**
   * Generate unique ID
   */
  generateId() {
    // Use RFC4122 v4 UUID for unique IDs
    return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
      (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
  },

  /**
   * Debounce function
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * Show toast notification
   */
  showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="flex items-center justify-between">
        <span>${this.escapeHtml(message)}</span>
        <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-white opacity-70 hover:opacity-100">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
    
    document.body.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Auto remove
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, duration);
    
    return toast;
  },

  /**
   * Deep clone object
   */
  deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (Array.isArray(obj)) return obj.map(item => this.deepClone(item));
    
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = this.deepClone(obj[key]);
      }
    }
    return cloned;
  },

  /**
   * Throttle function
   */
  throttle(func, limit) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },

  /**
   * Show keyboard shortcuts help
   */
  showKeyboardHelp() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
      <div class="bg-gray-800 rounded-xl p-6 shadow-lg w-full max-w-md">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-bold">Keyboard Shortcuts</h2>
          <button onclick="this.closest('.fixed').remove()" class="text-gray-400 hover:text-white">
            <i class="fas fa-times"></i>
          </button>
        </div>
        
        <div class="space-y-3 text-sm">
          <div class="flex justify-between">
            <span class="text-gray-300">New Task</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Ctrl+N</kbd>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-300">Export Tasks</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Ctrl+E</kbd>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-300">Search</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Ctrl+/</kbd>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-300">Close Modal</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Esc</kbd>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-300">Reorder Tasks</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Ctrl+↑/↓</kbd>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-300">Toggle Complete</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Enter</kbd>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-300">Help</span>
            <kbd class="bg-gray-700 px-2 py-1 rounded">Ctrl+?</kbd>
          </div>
        </div>
        
        <div class="mt-4 text-xs text-gray-400 text-center">
          Pro tip: Focus tasks with Tab, navigate with Arrow keys
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  }
};
