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
  INTEGRATIONS: {
    // Telemetry
    GA_MEASUREMENT_ID: '', // e.g., 'G-XXXXXXX'
    SENTRY_DSN: '', // e.g., 'https://<key>@o<org>.ingest.sentry.io/<project>'

    // Email (EmailJS - client side)
    EMAILJS_PUBLIC_KEY: '',
    EMAILJS_SERVICE_ID: '',
    EMAILJS_TEMPLATE_ID: '',

    // Push notifications (choose one provider)
    PUSH_PROVIDER: '', // 'onesignal' | 'fcm' | ''
    ONESIGNAL_APP_ID: '',
    FIREBASE_CONFIG: null, // { apiKey, authDomain, projectId, messagingSenderId, appId }

    // Serverless webhook notifications (configure in serverless env, not client!)
    WEBHOOK_ENDPOINT: '/.netlify/functions/notify',

    // Calendar features
    ENABLE_CALENDAR: true,
    ENABLE_ICS_EXPORT: true,

    // Feature flags
    EMAIL_ON_CREATE: false,
    EMAIL_ON_DUE: false,
    WEBHOOK_ON_CREATE: false,
    WEBHOOK_ON_DUE: true
  },
  
  CATEGORIES: {
    'Work': 'work',
    'Personal': 'personal',
    'Shopping': 'shopping',
    'Health': 'health',
    'Finance': 'finance',
    'General': 'general'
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
