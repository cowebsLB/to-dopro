/**
 * Enhanced Task Management System
 * Integrates all task functionality into the new architecture
 */

class TaskManager {
  formatDuration(duration) {
    // Simple implementation: return duration as string or formatted value
    if (!duration) return '';
    if (typeof duration === 'number') return duration + ' min';
    return duration.toString();
  }
  constructor() {
    this.tasks = [];
    this.currentFilter = 'all';
    this.currentSort = 'created';
    this.searchTerm = '';
    this.selectedTasks = new Set();
    this.supabaseUser = null;
    this.supabaseSyncEnabled = false;
    this.supabaseTable = 'tasks';
  }

  init() {
    this.checkSupabaseAuth().then(() => {
      this.loadTasks();
      this.bindEvents();
      this.render();
    });
  }

  async checkSupabaseAuth() {
    if (window.supabaseClient && window.supabaseClient.supabase) {
      const { data: { user } } = await window.supabaseClient.supabase.auth.getUser();
      this.supabaseUser = user;
      this.supabaseSyncEnabled = !!user;
    }
  }

  loadTasks() {
    if (this.supabaseSyncEnabled) {
      this.loadTasksFromSupabase();
    } else {
      const saved = localStorage.getItem('todos') || localStorage.getItem('todopro_tasks');
      if (saved) {
        try {
          this.tasks = JSON.parse(saved);
        } catch (e) {
          console.error('Failed to load tasks:', e);
          this.tasks = [];
        }
      }
    }
  }

  async loadTasksFromSupabase() {
    try {
      const { data, error } = await window.supabaseClient.supabase
        .from(this.supabaseTable)
        .select('*')
        .order('created', { ascending: false });
      if (error) throw error;
      this.tasks = data || [];
      this.render();
    } catch (e) {
      console.error('Supabase load error:', e);
      window.utils?.showToast('Failed to load tasks from cloud', 'error');
      this.tasks = [];
    }
  }

  saveTasks() {
    if (this.supabaseSyncEnabled) {
      this.saveTasksToSupabase();
    } else {
      try {
        localStorage.setItem('todos', JSON.stringify(this.tasks));
        localStorage.setItem('todopro_tasks', JSON.stringify(this.tasks));
      } catch (e) {
        console.error('Failed to save tasks:', e);
        if (window.utils && window.utils.showToast) {
          window.utils.showToast('Failed to save tasks - storage full', 'error');
        }
      }
    }
  }

  async saveTasksToSupabase() {
    try {
      // Upsert all tasks
      const { error } = await window.supabaseClient.supabase
        .from(this.supabaseTable)
        .upsert(this.tasks, { onConflict: ['id'] });
      if (error) {
        window.utils?.showToast('Failed to sync tasks to cloud: ' + error.message, 'error');
        throw error;
      }
      window.utils?.showToast('Tasks synced to cloud!', 'success');
    } catch (e) {
      console.error('Supabase save error:', e);
      window.utils?.showToast('Failed to sync tasks to cloud', 'error');
    }
  }

  addTask(taskData) {
    const task = {
      id: this.generateId(),
      text: taskData.text || '',
      description: taskData.description || '',
      priority: taskData.priority || 'medium',
      category: taskData.category || 'general',
      dueDate: taskData.dueDate || null,
      duration: taskData.duration || null,
      completed: false,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      tags: taskData.tags || [],
      subtasks: taskData.subtasks || [],
      estimatedMinutes: this.parseDuration(taskData.duration),
      user_id: this.supabaseUser?.id || null
    };

    this.tasks.unshift(task);
    this.saveTasks();
    this.render();

    // Log activity to history
    if (window.historyManager && window.historyManager.logActivity) {
      window.historyManager.logActivity('created', task.id, task.text, {
        priority: task.priority,
        category: task.category,
        dueDate: task.dueDate
      });
    }

    // Update dashboard if available
    if (window.dashboard && window.dashboard.updateStats) {
      window.dashboard.updateStats();
    }

    return task;
  }

  parseDuration(duration) {
    if (!duration) return null;
    if (duration === 'daily' || duration === 'weekly') return null;
    return parseInt(duration) || null;
  }

  updateTask(id, updates) {
    const taskIndex = this.tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return false;

    this.tasks[taskIndex] = {
      ...this.tasks[taskIndex],
      ...updates,
      updated: new Date().toISOString()
    };

    this.saveTasks();
    this.render();

    if (window.dashboard && window.dashboard.onTasksChanged) {
      window.dashboard.onTasksChanged();
    }

    return true;
  }

  deleteTask(id) {
    const taskIndex = this.tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return false;

    const task = this.tasks[taskIndex];
    this.tasks.splice(taskIndex, 1);
    if (this.supabaseSyncEnabled) {
      this.deleteTaskFromSupabase(id);
    }
    this.saveTasks();
    this.render();

    // Log activity to history
    if (window.historyManager && window.historyManager.logActivity) {
      window.historyManager.logActivity('deleted', task.id, task.text, {
        wasCompleted: task.completed
      });
    }

    if (window.utils && window.utils.showToast) {
      window.utils.showToast(`Task "${task.text}" deleted`, 'info');
    }

    if (window.dashboard && window.dashboard.onTasksChanged) {
      window.dashboard.onTasksChanged();
    }

    return true;
  }

  async loadTasksFromSupabase() {
    try {
      const { data, error } = await window.supabaseClient.supabase
        .from(this.supabaseTable)
        .select('*')
        .order('created', { ascending: false });
      if (error) throw error;
      this.tasks = data || [];
      this.render();
    } catch (e) {
      console.error('Supabase load error:', e);
      window.utils?.showToast('Failed to load tasks from cloud', 'error');
      this.tasks = [];
    }
  }

  async saveTasksToSupabase() {
    try {
      // Upsert all tasks
      const { error } = await window.supabaseClient.supabase
        .from(this.supabaseTable)
        .upsert(this.tasks, { onConflict: ['id'] });
      if (error) throw error;
      window.utils?.showToast('Tasks synced to cloud!', 'success');
    } catch (e) {
      console.error('Supabase save error:', e);
      window.utils?.showToast('Failed to sync tasks to cloud', 'error');
    }
  }

  async deleteTaskFromSupabase(id) {
    try {
      const { error } = await window.supabaseClient.supabase
        .from(this.supabaseTable)
        .delete()
        .eq('id', id);
      if (error) throw error;
    } catch (e) {
      console.error('Supabase delete error:', e);
    }
  }

  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return false;

    const wasCompleted = task.completed;
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    task.updated = new Date().toISOString();

    this.saveTasks();
    this.render();

    // Log activity to history
    if (window.historyManager && window.historyManager.logActivity) {
      const activityType = task.completed ? 'completed' : 'uncompleted';
      window.historyManager.logActivity(activityType, task.id, task.text, {
        priority: task.priority,
        category: task.category,
        previousState: wasCompleted ? 'completed' : 'pending'
      });
    }

    if (window.utils && window.utils.showToast) {
      const status = task.completed ? 'completed' : 'reactivated';
      window.utils.showToast(`Task ${status}!`, 'success');
    }

    if (window.dashboard && window.dashboard.onTasksChanged) {
      window.dashboard.onTasksChanged();
    }

    return true;
  }

  clearCompleted() {
    const completedCount = this.tasks.filter(t => t.completed).length;
    if (completedCount === 0) {
      if (window.utils && window.utils.showToast) {
        window.utils.showToast('No completed tasks to clear', 'info');
      }
      return;
    }

    if (confirm(`Clear ${completedCount} completed task(s)?`)) {
      this.tasks = this.tasks.filter(t => !t.completed);
      this.saveTasks();
      this.render();

      if (window.utils && window.utils.showToast) {
        window.utils.showToast(`Cleared ${completedCount} completed tasks`, 'success');
      }

      if (window.dashboard && window.dashboard.onTasksChanged) {
        window.dashboard.onTasksChanged();
      }
    }
  }

  getFilteredTasks() {
    let filtered = [...this.tasks];

    // Apply search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(task => 
        task.text.toLowerCase().includes(term) ||
        (task.description && task.description.toLowerCase().includes(term)) ||
        (task.category && task.category.toLowerCase().includes(term))
      );
    }

    // Apply status filter
    switch (this.currentFilter) {
      case 'active':
        filtered = filtered.filter(t => !t.completed);
        break;
      case 'completed':
        filtered = filtered.filter(t => t.completed);
        break;
      case 'high-priority':
        filtered = filtered.filter(t => t.priority === 'high');
        break;
      case 'overdue':
        filtered = filtered.filter(t => 
          !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
        );
        break;
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (this.currentSort) {
        case 'priority':
          const priorityOrder = { high: 3, medium: 2, low: 1 };
          return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
        case 'dueDate':
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        case 'alphabetical':
          return a.text.localeCompare(b.text);
        case 'created':
        default:
          return new Date(b.created) - new Date(a.created);
      }
    });

    return filtered;
  }

  render() {
    const taskList = document.getElementById('todo-list');
    if (!taskList) return;

    const filteredTasks = this.getFilteredTasks();
    
    if (filteredTasks.length === 0) {
      taskList.innerHTML = `
        <li class="p-8 text-center text-gray-400">
          <i class="fas fa-tasks text-4xl mb-4 block"></i>
          <p class="text-lg mb-2">No tasks found</p>
          <p class="text-sm">
            ${this.searchTerm ? 'Try adjusting your search' : 'Add a new task to get started'}
          </p>
        </li>
      `;
      this.updateStats();
      return;
    }

    taskList.innerHTML = filteredTasks.map(task => this.renderTask(task)).join('');
    this.updateStats();
    this.bindTaskEvents();
  }

  renderTask(task) {
    const isOverdue = !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
    const dueDateFormatted = task.dueDate ? 
      new Date(task.dueDate).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: new Date(task.dueDate).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
      }) : '';

    const priorityColors = {
      high: 'text-red-400 border-red-400',
      medium: 'text-yellow-400 border-yellow-400',
      low: 'text-green-400 border-green-400'
    };

    const priorityColor = priorityColors[task.priority] || 'text-gray-400 border-gray-400';

    return `
      <li class="task-item bg-gray-800 hover:bg-gray-750 transition-all duration-200 ${task.completed ? 'opacity-75' : ''}" 
          data-task-id="${task.id}">
        <div class="p-4">
          <div class="flex items-start gap-3">
            <!-- Checkbox -->
            <label class="relative flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                ${task.completed ? 'checked' : ''} 
                class="task-checkbox sr-only"
                data-task-id="${task.id}"
              >
              <div class="w-5 h-5 border-2 border-gray-500 rounded transition-all duration-200 flex items-center justify-center ${task.completed ? 'bg-green-500 border-green-500' : 'hover:border-blue-400'}">
                ${task.completed ? '<i class="fas fa-check text-white text-xs"></i>' : ''}
              </div>
            </label>

            <!-- Task Content -->
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-3">
                <div class="flex-1">
                  <h3 class="text-white font-medium ${task.completed ? 'line-through text-gray-400' : ''} break-words">
                    ${window.utils ? window.utils.escapeHtml(task.text) : task.text}
                  </h3>
                  
                  ${task.description ? `
                    <p class="text-gray-400 text-sm mt-1 ${task.completed ? 'line-through' : ''} break-words">
                      ${window.utils ? window.utils.escapeHtml(task.description) : task.description}
                    </p>
                  ` : ''}
                  
                  <!-- Task Meta -->
                  <div class="flex flex-wrap items-center gap-2 mt-2 text-xs">
                    <!-- Priority -->
                    <span class="px-2 py-1 rounded border ${priorityColor} bg-gray-700">
                      ${task.priority.toUpperCase()}
                    </span>
                    
                    <!-- Category -->
                    <span class="px-2 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      ${task.category}
                    </span>
                    
                    <!-- Duration -->
                    ${task.duration ? `
                      <span class="px-2 py-1 rounded bg-orange-500/20 text-orange-300 border border-orange-500/30">
                        <i class="fas fa-clock mr-1"></i>
                        ${this.formatDuration(task.duration)}
                      </span>
                    ` : ''}
                    
                    <!-- Tags -->
                    ${task.tags && task.tags.length > 0 ? task.tags.map(tag => `
                      <span class="px-2 py-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        #${tag}
                      </span>
                    `).join('') : ''}
                    
                    <!-- Due Date -->
                    ${task.dueDate ? `
                      <span class="px-2 py-1 rounded ${isOverdue ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-gray-600 text-gray-300'}">
                        <i class="fas fa-calendar-alt mr-1"></i>
                        ${dueDateFormatted}
                        ${isOverdue ? ' (Overdue)' : ''}
                      </span>
                    ` : ''}
                    
                    <!-- Created Date -->
                    <span class="text-gray-500">
                      Created ${new Date(task.created).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <!-- Actions -->
                <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    class="edit-task p-2 text-gray-400 hover:text-blue-400 transition-colors"
                    data-task-id="${task.id}"
                    title="Edit task"
                  >
                    <i class="fas fa-edit"></i>
                  </button>
                  <button 
                    class="delete-task p-2 text-gray-400 hover:text-red-400 transition-colors"
                    data-task-id="${task.id}"
                    title="Delete task"
                  >
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </li>
    `;
  }

  bindEvents() {
    // Search input
    const searchInput = document.getElementById('task-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value;
        this.render();
      });
    }

    // Add task button and input
    const addBtn = document.getElementById('add-btn');
    const todoInput = document.getElementById('todo-input');
    
    if (addBtn) {
  // Removed duplicate event binding to avoid conflicts with app-new.js
    }

    if (todoInput) {
      todoInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && todoInput.value.trim()) {
          this.quickAddTask(todoInput.value.trim());
          todoInput.value = '';
        }
      });
    }

    // Filter buttons
    const filterBtns = document.querySelectorAll('[data-filter]');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        // Update active state
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Apply filter
        this.currentFilter = btn.getAttribute('data-filter');
        this.render();
      });
    });

    // Sort select
    const sortSelect = document.getElementById('task-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.currentSort = e.target.value;
        this.render();
      });
    }

    // Bulk actions
    const bulkBtn = document.getElementById('bulk-actions');
    if (bulkBtn) {
      bulkBtn.addEventListener('click', () => this.showBulkActions());
    }
  }

  bindTaskEvents() {
    // Task checkboxes
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        const taskId = e.target.getAttribute('data-task-id');
        this.toggleTask(taskId);
      });
    });

    // Edit buttons
    document.querySelectorAll('.edit-task').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const taskId = e.target.closest('[data-task-id]').getAttribute('data-task-id');
        this.editTask(taskId);
      });
    });

    // Delete buttons
    document.querySelectorAll('.delete-task').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const taskId = e.target.closest('[data-task-id]').getAttribute('data-task-id');
        const task = this.tasks.find(t => t.id === taskId);
        if (task && window.modal) {
          window.modal.showConfirm(
            `Are you sure you want to delete "${task.text}"?`,
            () => this.deleteTask(taskId)
          );
        }
      });
    });

    // Add hover effect class to task items
    document.querySelectorAll('.task-item').forEach(item => {
      item.classList.add('group');
    });
  }

  quickAddTask(text) {
    this.addTask({ text });
  }

  showAddTaskModal() {
    if (!window.modal) return;

    const content = `
      <div class="max-w-2xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-xl font-bold text-white">Create New Task</h3>
          <div class="flex items-center space-x-2">
            <span class="text-xs text-gray-400">* Required fields</span>
            <button type="button" class="close-modal text-gray-400 hover:text-white transition-colors">
              <i class="fas fa-times text-lg"></i>
            </button>
          </div>
        </div>
        
        <form id="add-task-form" class="space-y-6">
          <!-- Task Title Section -->
          <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
            <label class="flex items-center text-sm font-medium mb-3 text-blue-400">
              <i class="fas fa-pencil-alt mr-2"></i>
              Task Title *
            </label>
            <input type="text" 
                   name="task-text" 
                   class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors" 
                   placeholder="Enter a clear, specific task title..."
                   required
                   minlength="3"
                   maxlength="100">
            <div class="text-xs text-gray-400 mt-2">
              <span class="char-count">0</span>/100 characters
            </div>
          </div>

          <!-- Description Section -->
          <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
            <label class="flex items-center text-sm font-medium mb-3 text-green-400">
              <i class="fas fa-align-left mr-2"></i>
              Description *
            </label>
            <textarea name="task-description" 
                      rows="4" 
                      class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-colors resize-none" 
                      placeholder="Provide detailed information about what needs to be done, including specific steps, requirements, or context..."
                      required
                      minlength="10"
                      maxlength="500"></textarea>
            <div class="text-xs text-gray-400 mt-2">
              <span class="desc-char-count">0</span>/500 characters • Minimum 10 characters required
            </div>
          </div>

          <!-- Priority and Category Section -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
              <label class="flex items-center text-sm font-medium mb-3 text-red-400">
                <i class="fas fa-exclamation-triangle mr-2"></i>
                Priority Level *
              </label>
              <select name="task-priority" 
                      class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-colors" 
                      required>
                <option value="">Select priority level...</option>
                <option value="low">🟢 Low - Nice to have, flexible timing</option>
                <option value="medium" selected>🟡 Medium - Important, should be done soon</option>
                <option value="high">🔴 High - Urgent, needs immediate attention</option>
              </select>
            </div>
            
            <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
              <label class="flex items-center text-sm font-medium mb-3 text-purple-400">
                <i class="fas fa-tags mr-2"></i>
                Category *
              </label>
              <select name="task-category" 
                      class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors" 
                      required>
                <option value="">Choose a category...</option>
                <option value="work">💼 Work - Professional tasks and projects</option>
                <option value="personal">🏠 Personal - Personal life and self-care</option>
                <option value="shopping">🛒 Shopping - Purchases and errands</option>
                <option value="health">🏥 Health - Medical, fitness, and wellness</option>
                <option value="education">📚 Education - Learning and skill development</option>
                <option value="finance">💰 Finance - Money management and bills</option>
                <option value="general">📝 General - Other miscellaneous tasks</option>
              </select>
            </div>
          </div>

          <!-- Date and Time Section -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
              <label class="flex items-center text-sm font-medium mb-3 text-yellow-400">
                <i class="fas fa-calendar-alt mr-2"></i>
                Due Date *
              </label>
              <input type="date" 
                     name="task-due-date" 
                     class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-colors" 
                     required
                     min="${new Date().toISOString().split('T')[0]}">
              <div class="text-xs text-gray-400 mt-2">
                Task deadline (cannot be in the past)
              </div>
            </div>
            
            <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
              <label class="flex items-center text-sm font-medium mb-3 text-cyan-400">
                <i class="fas fa-clock mr-2"></i>
                Estimated Duration
              </label>
              <select name="task-duration" 
                      class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors">
                <option value="">Select estimated time...</option>
                <option value="15">⚡ 15 minutes - Quick task</option>
                <option value="30">🕐 30 minutes - Short task</option>
                <option value="60">🕑 1 hour - Medium task</option>
                <option value="120">🕓 2 hours - Long task</option>
                <option value="240">🕕 4+ hours - Extended task</option>
                <option value="daily">📅 Daily recurring</option>
                <option value="weekly">📆 Weekly recurring</option>
              </select>
            </div>
          </div>

          <!-- Tags Section -->
          <div class="bg-gray-750 rounded-lg p-4 border border-gray-600">
            <label class="flex items-center text-sm font-medium mb-3 text-indigo-400">
              <i class="fas fa-hashtag mr-2"></i>
              Tags (Optional)
            </label>
            <input type="text" 
                   name="task-tags" 
                   class="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" 
                   placeholder="Enter tags separated by commas (e.g., urgent, meeting, research)"
                   maxlength="200">
            <div class="text-xs text-gray-400 mt-2">
              Add keywords to help organize and find this task later
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex space-x-4 pt-4 border-t border-gray-600">
            <button type="submit" 
                    class="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-6 py-3 rounded-lg font-medium transition-all duration-200 transform hover:scale-105 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-800">
              <i class="fas fa-plus mr-2"></i>
              Create Task
            </button>
            <button type="button" 
                    class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 px-6 py-3 rounded-lg font-medium transition-colors">
              <i class="fas fa-times mr-2"></i>
              Cancel
            </button>
          </div>
        </form>
      </div>
    `;

    const modal = window.modal.showModal(content);

    // Character counters
    const titleInput = modal.querySelector('input[name="task-text"]');
    const descInput = modal.querySelector('textarea[name="task-description"]');
    const charCount = modal.querySelector('.char-count');
    const descCharCount = modal.querySelector('.desc-char-count');

    titleInput.addEventListener('input', () => {
      charCount.textContent = titleInput.value.length;
      if (titleInput.value.length > 80) {
        charCount.classList.add('text-red-400');
      } else {
        charCount.classList.remove('text-red-400');
      }
    });

    descInput.addEventListener('input', () => {
      descCharCount.textContent = descInput.value.length;
      if (descInput.value.length > 400) {
        descCharCount.classList.add('text-red-400');
      } else {
        descCharCount.classList.remove('text-red-400');
      }
    });

    // Form validation and submission
    const form = modal.querySelector('#add-task-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const formData = new FormData(form);
      const taskText = formData.get('task-text')?.trim();
      const taskDesc = formData.get('task-description')?.trim();
      const taskPriority = formData.get('task-priority');
      const taskCategory = formData.get('task-category');
      const taskDueDate = formData.get('task-due-date');
      
      // Validation
      const errors = [];
      
      if (!taskText || taskText.length < 3) {
        errors.push('Task title must be at least 3 characters long');
      }
      
      if (!taskDesc || taskDesc.length < 10) {
        errors.push('Description must be at least 10 characters long');
      }
      
      if (!taskPriority) {
        errors.push('Priority level is required');
      }
      
      if (!taskCategory) {
        errors.push('Category is required');
      }
      
      if (!taskDueDate) {
        errors.push('Due date is required');
      } else {
        const selectedDate = new Date(taskDueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selectedDate < today) {
          errors.push('Due date cannot be in the past');
        }
      }
      
      if (errors.length > 0) {
        // Show validation errors
        this.showValidationErrors(errors, modal);
        return;
      }
      
      // Process tags
      const tagsInput = formData.get('task-tags')?.trim();
      const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
      
      const taskData = {
        text: taskText,
        description: taskDesc,
        priority: taskPriority,
        category: taskCategory,
        dueDate: taskDueDate,
        duration: formData.get('task-duration') || null,
        tags: tags
      };
      
      this.addTask(taskData);
      window.modal.closeModal();
      
      // Show success message
      if (window.utils && window.utils.showToast) {
        window.utils.showToast(`Task "${taskText}" created successfully!`, 'success', 3000);
      }
    });

    // Close modal events
    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
    
    modal.querySelector('.close-modal').addEventListener('click', () => {
      window.modal.closeModal();
    });

    // Focus first input
    titleInput.focus();
  }

  showValidationErrors(errors, modal) {
    // Remove existing error display
    const existingError = modal.querySelector('.validation-errors');
    if (existingError) {
      existingError.remove();
    }
    
    // Create error display
    const errorDiv = document.createElement('div');
    errorDiv.className = 'validation-errors bg-red-900/20 border border-red-600 rounded-lg p-4 mb-4';
    errorDiv.innerHTML = `
      <div class="flex items-start space-x-3">
        <i class="fas fa-exclamation-triangle text-red-500 mt-0.5"></i>
        <div>
          <h4 class="text-red-400 font-medium mb-2">Please fix the following errors:</h4>
          <ul class="list-disc list-inside space-y-1 text-sm text-red-300">
            ${errors.map(error => `<li>${error}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
    
    // Insert before form
    const form = modal.querySelector('#add-task-form');
    form.parentNode.insertBefore(errorDiv, form);
    
    // Scroll to top of modal
    modal.scrollTop = 0;
  }

  editTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task || !window.modal) return;

    const content = `
      <div>
        <h3 class="text-lg font-semibold mb-4">Edit Task</h3>
        <form id="edit-task-form" class="space-y-4">
          <input type="hidden" name="task-id" value="${task.id}">
          <div>
            <label class="block text-sm font-medium mb-2">Task Title *</label>
            <input type="text" name="task-text" value="${task.text}" class="w-full px-3 py-2 bg-gray-700 rounded-lg" required>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Description</label>
            <textarea name="task-description" rows="3" class="w-full px-3 py-2 bg-gray-700 rounded-lg">${task.description || ''}</textarea>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Priority</label>
              <select name="task-priority" class="w-full px-3 py-2 bg-gray-700 rounded-lg">
                <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
                <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Category</label>
              <select name="task-category" class="w-full px-3 py-2 bg-gray-700 rounded-lg">
                <option value="general" ${task.category === 'general' ? 'selected' : ''}>General</option>
                <option value="work" ${task.category === 'work' ? 'selected' : ''}>Work</option>
                <option value="personal" ${task.category === 'personal' ? 'selected' : ''}>Personal</option>
                <option value="shopping" ${task.category === 'shopping' ? 'selected' : ''}>Shopping</option>
                <option value="health" ${task.category === 'health' ? 'selected' : ''}>Health</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Due Date</label>
            <input type="date" name="task-due-date" value="${task.dueDate ? task.dueDate.split('T')[0] : ''}" class="w-full px-3 py-2 bg-gray-700 rounded-lg">
          </div>
          <div class="flex space-x-3">
            <button type="submit" class="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg">Update Task</button>
            <button type="button" class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg">Cancel</button>
          </div>
        </form>
      </div>
    `;

    const modal = window.modal.showModal(content);

    const form = modal.querySelector('#edit-task-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const updates = {
        text: formData.get('task-text'),
        description: formData.get('task-description'),
        priority: formData.get('task-priority') || 'medium',
        category: formData.get('task-category') || 'general',
        dueDate: formData.get('task-due-date') || null
      };
      
      if (updates.text.trim()) {
        this.updateTask(id, updates);
        window.modal.closeModal();
      }
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  showBulkActions() {
    const actions = [
      'Mark all as complete',
      'Mark all as incomplete', 
      'Delete all completed',
      'Delete all tasks'
    ];

    const action = prompt(`Choose action:\n${actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`);
    const actionIndex = parseInt(action) - 1;

    if (actionIndex >= 0 && actionIndex < actions.length) {
      switch (actionIndex) {
        case 0: // Mark all complete
          this.tasks.forEach(task => {
            if (!task.completed) {
              task.completed = true;
              task.completedAt = new Date().toISOString();
            }
          });
          break;
        case 1: // Mark all incomplete
          this.tasks.forEach(task => {
            task.completed = false;
            task.completedAt = null;
          });
          break;
        case 2: // Delete completed
          this.clearCompleted();
          return;
        case 3: // Delete all
          if (confirm('Delete ALL tasks? This cannot be undone.')) {
            this.tasks = [];
          } else {
            return;
          }
          break;
      }
      
      this.saveTasks();
      this.render();
      
      if (window.utils && window.utils.showToast) {
        window.utils.showToast('Bulk action completed', 'success');
      }
    }
  }

  updateStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const overdue = this.tasks.filter(t => 
      !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
    ).length;

    this.updateStatElement('total-tasks', total);
    this.updateStatElement('completed-tasks', completed);
    this.updateStatElement('pending-tasks', pending);
    this.updateStatElement('overdue-tasks', overdue);
  }

  updateStatElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  generateId() {
    return Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  // Public API
  getTasks() {
    return [...this.tasks];
  }

  getTaskById(id) {
    return this.tasks.find(t => t.id === id);
  }

  exportTasks() {
    const data = {
      tasks: this.tasks,
      exportDate: new Date().toISOString(),
      version: '2.0.0'
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tasks-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    if (window.utils && window.utils.showToast) {
      window.utils.showToast('Tasks exported successfully!', 'success');
    }
  }

  importTasks(jsonData) {
    try {
      const data = JSON.parse(jsonData);
      if (data.tasks && Array.isArray(data.tasks)) {
        this.tasks = data.tasks;
        this.saveTasks();
        this.render();
        
        if (window.utils && window.utils.showToast) {
          window.utils.showToast(`Imported ${data.tasks.length} tasks`, 'success');
        }
      }
    } catch (e) {
      console.error('Import failed:', e);
      if (window.utils && window.utils.showToast) {
        window.utils.showToast('Import failed - invalid file format', 'error');
      }
    }
  }
}

// Initialize task manager
window.taskManager = new TaskManager();

// Auto-initialize when navigation loads tasks section
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.navigation && typeof window.navigation.getCurrentSection === 'function' && window.navigation.getCurrentSection() === 'tasks') {
      window.taskManager.init();
    }
  });
} else {
  if (window.navigation && typeof window.navigation.getCurrentSection === 'function' && window.navigation.getCurrentSection() === 'tasks') {
    window.taskManager.init();
  }
}
