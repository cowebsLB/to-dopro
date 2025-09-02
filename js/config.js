/**
 * Configuration and global variables
 */

// Application state
window.TodoApp = {
  filter: 'all',
  searchTerm: '',
  sortBy: 'created',
  viewMode: 'list',
  isDarkMode: true,
  draggedItem: null,
  editingTaskId: null,
  todos: []
};

// DOM element selectors
window.TodoApp.elements = {
  input: null,
  addBtn: null,
  list: null,
  modalBg: null,
  
  // Will be initialized when DOM is ready
  init() {
    this.input = document.getElementById('todo-input');
    this.addBtn = document.getElementById('add-btn');
    this.list = document.getElementById('todo-list');
    this.modalBg = document.getElementById('modal-bg');
  }
};

// Application constants
window.TodoApp.constants = {
  STORAGE_KEY: 'todos',
  THEME_STORAGE_KEY: 'isDarkMode',
  
  CATEGORIES: {
    'Work': '💼',
    'Personal': '👤',
    'Shopping': '🛒',
    'Health': '🏥',
    'Finance': '💰',
    'General': '📝'
  },
  
  PRIORITY_COLORS: {
    'High': 'bg-red-500',
    'Medium': 'bg-yellow-500',
    'Low': 'bg-green-500'
  },
  
  FILTER_BUTTONS: {
    'filter-all': 'all',
    'filter-active': 'active', 
    'filter-completed': 'completed',
    'filter-high': 'high',
    'filter-overdue': 'overdue'
  }
};
