/**
 * Local storage management
 */

window.TodoApp.storage = {
  /**
   * Load todos from localStorage
   */
  loadTodos() {
    try {
      const stored = localStorage.getItem(window.TodoApp.constants.STORAGE_KEY);
      let todos = stored ? JSON.parse(stored) : [];
      
      // Validate data structure
      if (!Array.isArray(todos)) {
        console.warn('Invalid todos data structure, resetting to empty array');
        return [];
      }
      
      // Migrate old todos to new structure if needed
      if (todos.length > 0 && !todos[0].id) {
        todos = todos.map((todo, index) => ({
          id: Date.now() + index,
          text: todo.text || '',
          done: todo.done || false,
          dueDate: todo.dueDate || '',
          priority: todo.priority || '',
          category: 'General',
          notes: '',
          created: new Date().toISOString(),
          completed: todo.done ? new Date().toISOString() : null,
          subtasks: []
        }));
        this.saveTodos(todos);
      }
      
      return todos;
    } catch (error) {
      console.error('Error loading todos from localStorage:', error);
      return [];
    }
  },

  /**
   * Save todos to localStorage
   */
  saveTodos(todos) {
    try {
      const data = JSON.stringify(todos);
      localStorage.setItem(window.TodoApp.constants.STORAGE_KEY, data);
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        console.error('Storage quota exceeded');
        if (window.TodoApp.utils) {
          window.TodoApp.utils.showToast(
            'Storage full! Please export and clear some tasks.', 
            'error', 
            8000
          );
        }
        
        // Try to free up space by removing old completed tasks
        const filteredTodos = todos.filter(todo => !todo.done || 
          (todo.completed && new Date() - new Date(todo.completed) < 30 * 24 * 60 * 60 * 1000) // Keep completed tasks from last 30 days
        );
        
        if (filteredTodos.length < todos.length) {
          try {
            localStorage.setItem(window.TodoApp.constants.STORAGE_KEY, JSON.stringify(filteredTodos));
            if (window.TodoApp.utils) {
              window.TodoApp.utils.showToast(
                `Cleared ${todos.length - filteredTodos.length} old completed tasks to free space.`, 
                'warning', 
                5000
              );
            }
          } catch (retryError) {
            console.error('Failed to save even after cleanup:', retryError);
          }
        }
      } else {
        console.error('Error saving todos:', error);
        if (window.TodoApp.utils) {
          window.TodoApp.utils.showToast('Failed to save tasks. Changes may be lost.', 'error', 5000);
        }
      }
    }
  },

  /**
   * Load theme preference
   */
  loadTheme() {
    return localStorage.getItem(window.TodoApp.constants.THEME_STORAGE_KEY) !== 'false';
  },

  /**
   * Save theme preference
   */
  saveTheme(isDarkMode) {
    localStorage.setItem(window.TodoApp.constants.THEME_STORAGE_KEY, isDarkMode);
  },

  /**
   * Export todos as JSON
   */
  exportData() {
    return {
      todos: window.TodoApp.todos,
      exportDate: new Date().toISOString(),
      version: '2.0'
    };
  },

  /**
   * Import todos from data object
   */
  importData(data) {
    if (data.todos && Array.isArray(data.todos)) {
      window.TodoApp.todos = data.todos;
      this.saveTodos(data.todos);
      return true;
    }
    return false;
  }
};

// Make storage globally available for backward compatibility
window.storage = window.TodoApp.storage;
