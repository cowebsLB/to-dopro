/**
 * Subtasks Manager
 * Handles subtask creation and management within parent tasks
 */

class SubtasksManager {
  constructor() {
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.bindEvents();
    this.updateDisplay();
    this.isInitialized = true;
  }

  bindEvents() {
    // Quick actions
    document.getElementById('create-subtask-template')?.addEventListener('click', () => this.showTemplateModal());
    document.getElementById('bulk-add-subtasks')?.addEventListener('click', () => this.showBulkAddModal());
    document.getElementById('convert-to-task')?.addEventListener('click', () => this.showConvertModal());

    // Template clicks
    document.querySelectorAll('[data-template]').forEach(template => {
      template.addEventListener('click', (e) => {
        const templateType = e.target.dataset.template;
        this.applyTemplate(templateType);
      });
    });
  }

  updateDisplay() {
    this.updateOverview();
    this.updateTasksWithSubtasks();
  }

  updateOverview() {
    if (!window.taskManager) return;

    const allSubtasks = this.getAllSubtasks();
    const completedSubtasks = allSubtasks.filter(subtask => subtask.completed);
    const progressPercentage = allSubtasks.length > 0 ? Math.round((completedSubtasks.length / allSubtasks.length) * 100) : 0;

    document.getElementById('total-subtasks').textContent = allSubtasks.length;
    document.getElementById('completed-subtasks').textContent = completedSubtasks.length;
    document.getElementById('progress-percentage').textContent = progressPercentage + '%';
  }

  updateTasksWithSubtasks() {
    const container = document.getElementById('tasks-with-subtasks');
    if (!container || !window.taskManager) return;

    const tasksWithSubtasks = window.taskManager.tasks.filter(task => task.subtasks && task.subtasks.length > 0);

    if (tasksWithSubtasks.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8">
          No tasks with subtasks yet. Add subtasks to existing tasks!
        </div>
      `;
      return;
    }

    container.innerHTML = tasksWithSubtasks.map(task => {
      const completedSubtasks = task.subtasks.filter(subtask => subtask.completed).length;
      const progressPercentage = Math.round((completedSubtasks / task.subtasks.length) * 100);

      return `
        <div class="bg-gray-700 rounded-lg p-4">
          <div class="flex items-center justify-between mb-3">
            <h4 class="font-semibold">${task.text}</h4>
            <span class="text-sm text-gray-400">${completedSubtasks}/${task.subtasks.length} completed</span>
          </div>
          <div class="w-full bg-gray-600 rounded-full h-2 mb-3">
            <div class="bg-blue-500 h-2 rounded-full" style="width: ${progressPercentage}%"></div>
          </div>
          <div class="space-y-2">
            ${task.subtasks.map(subtask => `
              <div class="flex items-center space-x-2 text-sm">
                <input type="checkbox" ${subtask.completed ? 'checked' : ''} 
                       onchange="window.subtasksManager.toggleSubtask('${task.id}', '${subtask.id}')"
                       class="rounded">
                <span class="${subtask.completed ? 'line-through text-gray-400' : ''}">${subtask.text}</span>
              </div>
            `).join('')}
          </div>
          <div class="flex space-x-2 mt-3">
            <button onclick="window.subtasksManager.addSubtaskToTask('${task.id}')" 
                    class="text-xs bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded transition">
              <i class="fas fa-plus mr-1"></i>Add Subtask
            </button>
            <button onclick="window.subtasksManager.editSubtasks('${task.id}')" 
                    class="text-xs bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded transition">
              <i class="fas fa-edit mr-1"></i>Edit
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  getAllSubtasks() {
    if (!window.taskManager) return [];
    
    return window.taskManager.tasks.reduce((subtasks, task) => {
      if (task.subtasks && task.subtasks.length > 0) {
        return subtasks.concat(task.subtasks);
      }
      return subtasks;
    }, []);
  }

  toggleSubtask(taskId, subtaskId) {
    if (!window.taskManager) return;

    const task = window.taskManager.tasks.find(t => t.id === taskId);
    if (!task || !task.subtasks) return;

    const subtask = task.subtasks.find(s => s.id === subtaskId);
    if (!subtask) return;

    subtask.completed = !subtask.completed;
    subtask.completedAt = subtask.completed ? new Date().toISOString() : null;

    // Check if all subtasks are completed to auto-complete parent task
    const allCompleted = task.subtasks.every(s => s.completed);
    if (allCompleted && !task.completed) {
      if (confirm('All subtasks completed! Mark the main task as completed too?')) {
        window.taskManager.toggleTask(taskId);
      }
    }

    window.taskManager.saveTasks();
    this.updateDisplay();
  }

  addSubtaskToTask(taskId) {
    if (!window.modal || !window.taskManager) return;

    const task = window.taskManager.tasks.find(t => t.id === taskId);
    if (!task) return;

    const content = `
      <div class="max-w-md mx-auto">
        <h3 class="text-lg font-semibold mb-4">Add Subtask to "${task.text}"</h3>
        <div class="space-y-4">
          <input type="text" id="subtask-text" placeholder="Subtask description..." 
                 class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">
          <textarea id="subtask-notes" placeholder="Additional notes (optional)..." rows="3"
                    class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500"></textarea>
          <select id="subtask-priority" class="w-full p-3 bg-gray-700 rounded-lg">
            <option value="low">Low Priority</option>
            <option value="medium" selected>Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
          <div class="flex space-x-3">
            <button id="add-subtask" class="flex-1 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg transition">
              Add Subtask
            </button>
            <button class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#add-subtask').addEventListener('click', () => {
      const text = modal.querySelector('#subtask-text').value.trim();
      const notes = modal.querySelector('#subtask-notes').value.trim();
      const priority = modal.querySelector('#subtask-priority').value;

      if (!text) {
        this.showError('Subtask description is required');
        return;
      }

      const subtask = {
        id: this.generateId(),
        text,
        notes,
        priority,
        completed: false,
        created: new Date().toISOString()
      };

      if (!task.subtasks) {
        task.subtasks = [];
      }
      task.subtasks.push(subtask);

      window.taskManager.saveTasks();
      this.updateDisplay();
      window.modal.closeModal();
      this.showSuccess('Subtask added successfully!');
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });

    modal.querySelector('#subtask-text').focus();
  }

  applyTemplate(templateType) {
    const templates = {
      project: [
        'Define project scope and requirements',
        'Create project timeline and milestones',
        'Assign team members and responsibilities',
        'Set up project communication channels',
        'Review and approve final deliverables'
      ],
      research: [
        'Define research questions and objectives',
        'Gather background information and sources',
        'Conduct primary research and data collection',
        'Analyze findings and draw conclusions',
        'Prepare research report and presentation'
      ],
      meeting: [
        'Set meeting agenda and objectives',
        'Send calendar invites to participants',
        'Prepare necessary documents and materials',
        'Conduct the meeting and take notes',
        'Follow up with action items and summary'
      ],
      travel: [
        'Research destination and create itinerary',
        'Book flights and accommodation',
        'Arrange transportation and transfers',
        'Pack luggage and prepare documents',
        'Confirm all bookings before departure'
      ]
    };

    const subtasks = templates[templateType] || [];
    this.showBulkAddModal(subtasks);
  }

  showBulkAddModal(predefinedSubtasks = []) {
    if (!window.modal) return;

    const content = `
      <div class="max-w-2xl mx-auto">
        <h3 class="text-lg font-semibold mb-4">Bulk Add Subtasks</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Select Parent Task</label>
            <select id="bulk-parent-task" class="w-full p-3 bg-gray-700 rounded-lg">
              <option value="">Choose a task...</option>
              ${window.taskManager ? window.taskManager.tasks.map(task => 
                `<option value="${task.id}">${task.text}</option>`
              ).join('') : ''}
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Subtasks (one per line)</label>
            <textarea id="bulk-subtasks" rows="8" placeholder="Enter subtasks, one per line..." 
                      class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">${predefinedSubtasks.join('\n')}</textarea>
          </div>
          <div class="flex space-x-3">
            <button id="bulk-add-subtasks-btn" class="flex-1 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg transition">
              Add All Subtasks
            </button>
            <button class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#bulk-add-subtasks-btn').addEventListener('click', () => {
      const taskId = modal.querySelector('#bulk-parent-task').value;
      const subtasksText = modal.querySelector('#bulk-subtasks').value.trim();

      if (!taskId) {
        this.showError('Please select a parent task');
        return;
      }

      if (!subtasksText) {
        this.showError('Please enter subtasks');
        return;
      }

      const task = window.taskManager.tasks.find(t => t.id === taskId);
      if (!task) return;

      const subtaskLines = subtasksText.split('\n').filter(line => line.trim());
      if (!task.subtasks) {
        task.subtasks = [];
      }

      subtaskLines.forEach(line => {
        const subtask = {
          id: this.generateId(),
          text: line.trim(),
          notes: '',
          priority: 'medium',
          completed: false,
          created: new Date().toISOString()
        };
        task.subtasks.push(subtask);
      });

      window.taskManager.saveTasks();
      this.updateDisplay();
      window.modal.closeModal();
      this.showSuccess(`Added ${subtaskLines.length} subtasks successfully!`);
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  showTemplateModal() {
    this.showInfo('Subtask templates feature coming soon!');
  }

  showConvertModal() {
    this.showInfo('Convert subtask to task feature coming soon!');
  }

  generateId() {
    return 'subtask_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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

// Initialize subtasks manager
window.subtasksManager = new SubtasksManager();
