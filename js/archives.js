/**
 * Archives Manager
 * Handles archived and completed task management
 */

class ArchivesManager {
  constructor() {
    this.archivedTasks = [];
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.loadArchivedTasks();
    this.bindEvents();
    this.updateDisplay();
    this.isInitialized = true;
  }

  bindEvents() {
    // Archive actions
    document.getElementById('auto-archive-btn')?.addEventListener('click', () => this.autoArchive());
    document.getElementById('bulk-restore-btn')?.addEventListener('click', () => this.showBulkRestoreModal());
    document.getElementById('permanent-delete-btn')?.addEventListener('click', () => this.showPermanentDeleteModal());

    // Filters
    document.getElementById('archive-date-filter')?.addEventListener('change', (e) => this.filterByDate(e.target.value));
    document.getElementById('archive-category-filter')?.addEventListener('change', (e) => this.filterByCategory(e.target.value));

    // Search
    document.getElementById('archive-search')?.addEventListener('input', (e) => this.searchArchives(e.target.value));

    // Export
    document.getElementById('archive-export')?.addEventListener('click', () => this.exportArchives());

    // Auto-archive settings
    document.getElementById('auto-archive-days')?.addEventListener('change', (e) => this.updateAutoArchiveSetting(e.target.value));
  }

  updateDisplay() {
    this.updateStatistics();
    this.updateArchivedTasksList();
    this.populateCategoryFilter();
  }

  updateStatistics() {
    const archivedCount = this.archivedTasks.length;
    const thisMonth = this.getTasksFromThisMonth().length;

    document.getElementById('archived-count').textContent = archivedCount;
    document.getElementById('completed-this-month').textContent = thisMonth;
  }

  updateArchivedTasksList() {
    const container = document.getElementById('archived-tasks-list');
    if (!container) return;

    if (this.archivedTasks.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8">
          No archived tasks yet. Completed tasks will appear here.
        </div>
      `;
      return;
    }

    // Sort by archived date (most recent first)
    const sortedTasks = [...this.archivedTasks].sort((a, b) => 
      new Date(b.archivedAt || b.completedAt) - new Date(a.archivedAt || a.completedAt)
    );

    container.innerHTML = sortedTasks.map(task => {
      const archivedDate = new Date(task.archivedAt || task.completedAt).toLocaleDateString();
      const priorityColor = this.getPriorityColor(task.priority);

      return `
        <div class="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors">
          <div class="flex items-start justify-between mb-2">
            <div class="flex-1">
              <h4 class="font-semibold text-gray-300 line-through">${task.text}</h4>
              ${task.description ? `<p class="text-sm text-gray-400 mt-1">${task.description}</p>` : ''}
            </div>
            <div class="flex space-x-1 ml-3">
              <button onclick="window.archivesManager.restoreTask('${task.id}')" 
                      class="p-2 text-gray-400 hover:text-green-400 transition-colors" title="Restore">
                <i class="fas fa-undo"></i>
              </button>
              <button onclick="window.archivesManager.permanentDelete('${task.id}')" 
                      class="p-2 text-gray-400 hover:text-red-400 transition-colors" title="Delete Permanently">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </div>
          <div class="flex items-center justify-between text-xs">
            <div class="space-x-2">
              <span class="bg-${priorityColor} px-2 py-1 rounded">${task.priority}</span>
              <span class="bg-gray-600 px-2 py-1 rounded">${task.category}</span>
              ${task.tags && task.tags.length > 0 ? task.tags.map(tag => 
                `<span class="bg-indigo-600 px-2 py-1 rounded">#${tag}</span>`
              ).join(' ') : ''}
            </div>
            <span class="text-gray-400">Archived ${archivedDate}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  autoArchive() {
    if (!window.taskManager) {
      this.showError('Task manager not available');
      return;
    }

    const autoArchiveDays = parseInt(document.getElementById('auto-archive-days')?.value || '30');
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - autoArchiveDays);

    const tasksToArchive = window.taskManager.tasks.filter(task => 
      task.completed && 
      task.completedAt && 
      new Date(task.completedAt) <= cutoffDate
    );

    if (tasksToArchive.length === 0) {
      this.showInfo('No tasks to auto-archive');
      return;
    }

    if (!window.modal) return;

    window.modal.showConfirm(
      `Archive ${tasksToArchive.length} completed tasks older than ${autoArchiveDays} days?`,
      () => {
        tasksToArchive.forEach(task => {
          this.archiveTask(task, false);
        });

        // Remove from active tasks
        window.taskManager.tasks = window.taskManager.tasks.filter(task => 
          !tasksToArchive.find(archived => archived.id === task.id)
        );

        window.taskManager.saveTasks();
        this.saveArchivedTasks();
        this.updateDisplay();
        this.showSuccess(`Archived ${tasksToArchive.length} tasks successfully!`);
      }
    );
  }

  archiveTask(task, updateDisplay = true) {
    const archivedTask = {
      ...task,
      archivedAt: new Date().toISOString()
    };

    this.archivedTasks.push(archivedTask);

    if (updateDisplay) {
      this.saveArchivedTasks();
      this.updateDisplay();
    }
  }

  restoreTask(taskId) {
    if (!window.modal || !window.taskManager) return;

    const task = this.archivedTasks.find(t => t.id === taskId);
    if (!task) return;

    window.modal.showConfirm(
      `Restore "${task.text}" to active tasks?`,
      () => {
        // Remove from archives
        this.archivedTasks = this.archivedTasks.filter(t => t.id !== taskId);

        // Add back to active tasks
        const restoredTask = { ...task };
        delete restoredTask.archivedAt;
        restoredTask.restoredAt = new Date().toISOString();

        window.taskManager.tasks.push(restoredTask);
        window.taskManager.saveTasks();
        this.saveArchivedTasks();
        this.updateDisplay();

        this.showSuccess('Task restored successfully!');
      }
    );
  }

  permanentDelete(taskId) {
    if (!window.modal) return;

    const task = this.archivedTasks.find(t => t.id === taskId);
    if (!task) return;

    window.modal.showConfirm(
      `Permanently delete "${task.text}"? This action cannot be undone.`,
      () => {
        this.archivedTasks = this.archivedTasks.filter(t => t.id !== taskId);
        this.saveArchivedTasks();
        this.updateDisplay();
        this.showSuccess('Task deleted permanently!');
      }
    );
  }

  showBulkRestoreModal() {
    if (!window.modal || this.archivedTasks.length === 0) {
      this.showError('No archived tasks to restore');
      return;
    }

    const content = `
      <div class="max-w-2xl mx-auto">
        <h3 class="text-lg font-semibold mb-4">Bulk Restore Tasks</h3>
        <div class="space-y-4">
          <div class="max-h-64 overflow-y-auto space-y-2">
            ${this.archivedTasks.map(task => `
              <label class="flex items-center space-x-3 p-2 bg-gray-700 rounded cursor-pointer hover:bg-gray-600">
                <input type="checkbox" value="${task.id}" class="restore-checkbox">
                <span class="flex-1">${task.text}</span>
                <span class="text-xs text-gray-400">${new Date(task.archivedAt || task.completedAt).toLocaleDateString()}</span>
              </label>
            `).join('')}
          </div>
          <div class="flex space-x-3">
            <button id="restore-selected" class="flex-1 bg-green-600 hover:bg-green-700 p-3 rounded-lg transition">
              Restore Selected
            </button>
            <button class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#restore-selected').addEventListener('click', () => {
      const selectedIds = Array.from(modal.querySelectorAll('.restore-checkbox:checked')).map(cb => cb.value);
      
      if (selectedIds.length === 0) {
        this.showError('Please select tasks to restore');
        return;
      }

      selectedIds.forEach(taskId => {
        const task = this.archivedTasks.find(t => t.id === taskId);
        if (task) {
          // Remove from archives
          this.archivedTasks = this.archivedTasks.filter(t => t.id !== taskId);

          // Add back to active tasks
          const restoredTask = { ...task };
          delete restoredTask.archivedAt;
          restoredTask.restoredAt = new Date().toISOString();

          window.taskManager.tasks.push(restoredTask);
        }
      });

      window.taskManager.saveTasks();
      this.saveArchivedTasks();
      this.updateDisplay();
      window.modal.closeModal();
      this.showSuccess(`Restored ${selectedIds.length} tasks successfully!`);
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  showPermanentDeleteModal() {
    if (!window.modal || this.archivedTasks.length === 0) {
      this.showError('No archived tasks to delete');
      return;
    }

    window.modal.showConfirm(
      'Permanently delete ALL archived tasks? This action cannot be undone.',
      () => {
        const count = this.archivedTasks.length;
        this.archivedTasks = [];
        this.saveArchivedTasks();
        this.updateDisplay();
        this.showSuccess(`Permanently deleted ${count} tasks!`);
      }
    );
  }

  filterByDate(period) {
    // Implementation for date filtering
    this.showInfo(`Filtering by ${period} - feature coming soon!`);
  }

  filterByCategory(category) {
    // Implementation for category filtering
    this.showInfo(`Filtering by ${category} - feature coming soon!`);
  }

  searchArchives(query) {
    // Implementation for search
    if (query.length > 2) {
      this.showInfo(`Searching for "${query}" - feature coming soon!`);
    }
  }

  exportArchives() {
    if (this.archivedTasks.length === 0) {
      this.showError('No archived tasks to export');
      return;
    }

    const data = {
      archivedTasks: this.archivedTasks,
      exported: new Date().toISOString(),
      version: '1.0'
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archived-tasks-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    this.showSuccess('Archived tasks exported successfully!');
  }

  updateAutoArchiveSetting(days) {
    try {
      localStorage.setItem('auto-archive-days', days);
      this.showInfo(`Auto-archive set to ${days === 'never' ? 'never' : days + ' days'}`);
    } catch (error) {
      console.error('Error saving auto-archive setting:', error);
    }
  }

  populateCategoryFilter() {
    const filter = document.getElementById('archive-category-filter');
    if (!filter || !window.taskManager) return;

    const categories = [...new Set(this.archivedTasks.map(task => task.category))];
    
    // Keep "All Categories" option and add others
    const currentOptions = filter.querySelectorAll('option:not([value="all"])');
    currentOptions.forEach(option => option.remove());

    categories.forEach(category => {
      if (category) {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        filter.appendChild(option);
      }
    });
  }

  getTasksFromThisMonth() {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    return this.archivedTasks.filter(task => {
      const archivedDate = new Date(task.archivedAt || task.completedAt);
      return archivedDate.getMonth() === thisMonth && archivedDate.getFullYear() === thisYear;
    });
  }

  getPriorityColor(priority) {
    const colors = {
      high: 'red-600',
      medium: 'yellow-600',
      low: 'green-600'
    };
    return colors[priority] || 'gray-600';
  }

  loadArchivedTasks() {
    try {
      const saved = localStorage.getItem('todo-archived-tasks');
      if (saved) {
        this.archivedTasks = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Error loading archived tasks:', error);
      this.archivedTasks = [];
    }
  }

  saveArchivedTasks() {
    try {
      localStorage.setItem('todo-archived-tasks', JSON.stringify(this.archivedTasks));
    } catch (error) {
      console.error('Error saving archived tasks:', error);
    }
  }

  showSuccess(message) {
    if (window.utils && window.utils.showToast) {
      window.utils.showToast(message, 'success', 3000);
    }
  }

  showError(message) {
    if (window.utils && window.utils.showToast) {
      window.utils.showToast(message, 'error', 3000);
    }
  }

  showInfo(message) {
    if (window.utils && window.utils.showToast) {
      window.utils.showToast(message, 'info', 3000);
    }
  }
}

// Initialize archives manager
window.archivesManager = new ArchivesManager();
