/**
 * Goals Manager
 * Handles goal setting, tracking, and achievement
 */

class GoalsManager {
  constructor() {
    this.goals = [];
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.loadGoals();
    this.bindEvents();
    this.updateDisplay();
    this.isInitialized = true;
  }

  bindEvents() {
    // Create goal
    document.getElementById('create-goal-btn')?.addEventListener('click', () => this.createGoal());

    // Template clicks
    document.querySelectorAll('[data-template]').forEach(template => {
      template.addEventListener('click', (e) => {
        const templateType = e.target.dataset.template;
        this.applyTemplate(templateType);
      });
    });

    // Timeframe change
    document.getElementById('goal-timeframe')?.addEventListener('change', (e) => {
      this.updateDeadlineField(e.target.value);
    });
  }

  createGoal() {
    const title = document.getElementById('goal-title')?.value.trim();
    const description = document.getElementById('goal-description')?.value.trim();
    const category = document.getElementById('goal-category')?.value;
    const timeframe = document.getElementById('goal-timeframe')?.value;
    const deadline = document.getElementById('goal-deadline')?.value;
    const target = document.getElementById('goal-target')?.value;
    const unit = document.getElementById('goal-unit')?.value.trim();

    if (!title) {
      this.showError('Goal title is required');
      return;
    }

    if (!deadline) {
      this.showError('Goal deadline is required');
      return;
    }

    const deadlineDate = new Date(deadline);
    if (deadlineDate <= new Date()) {
      this.showError('Goal deadline must be in the future');
      return;
    }

    const goal = {
      id: this.generateId(),
      title,
      description,
      category,
      timeframe,
      deadline: deadlineDate.toISOString(),
      target: target ? parseInt(target) : null,
      unit,
      current: 0,
      status: 'active',
      created: new Date().toISOString(),
      milestones: [],
      updates: []
    };

    this.goals.push(goal);
    this.saveGoals();
    this.updateDisplay();
    this.clearForm();
    this.showSuccess(`Goal "${title}" created successfully!`);
  }

  updateGoal(goalId, progress) {
    const goal = this.goals.find(g => g.id === goalId);
    if (!goal) return;

    const oldProgress = goal.current;
    goal.current = Math.max(0, progress);
    goal.updated = new Date().toISOString();

    // Add update log
    goal.updates.push({
      date: new Date().toISOString(),
      oldValue: oldProgress,
      newValue: goal.current,
      change: goal.current - oldProgress
    });

    // Check if goal is completed
    if (goal.target && goal.current >= goal.target && goal.status === 'active') {
      goal.status = 'completed';
      goal.completedAt = new Date().toISOString();
      this.showGoalCompletedModal(goal);
    }

    this.saveGoals();
    this.updateDisplay();
  }

  showGoalCompletedModal(goal) {
    if (!window.modal) return;

    const content = `
      <div class="max-w-md mx-auto text-center">
        <div class="w-20 h-20 mx-auto mb-4 bg-green-500/20 rounded-full flex items-center justify-center">
          <i class="fas fa-trophy text-green-500 text-3xl"></i>
        </div>
        <h3 class="text-2xl font-bold mb-2 text-green-400">Goal Achieved! 🎉</h3>
        <p class="text-lg mb-2">"${goal.title}"</p>
        <p class="text-gray-300 mb-6">Congratulations on reaching your target!</p>
        <div class="space-y-3">
          <button id="share-achievement" class="w-full bg-blue-600 hover:bg-blue-700 p-3 rounded-lg transition">
            <i class="fas fa-share mr-2"></i>Share Achievement
          </button>
          <button id="set-new-goal" class="w-full bg-green-600 hover:bg-green-700 p-3 rounded-lg transition">
            <i class="fas fa-plus mr-2"></i>Set New Goal
          </button>
          <button class="dismiss-btn w-full bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
            <i class="fas fa-times mr-2"></i>Close
          </button>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#share-achievement').addEventListener('click', () => {
      this.shareAchievement(goal);
      window.modal.closeModal();
    });

    modal.querySelector('#set-new-goal').addEventListener('click', () => {
      window.modal.closeModal();
      // Focus on goal creation form
      document.getElementById('goal-title')?.focus();
    });

    modal.querySelector('.dismiss-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  deleteGoal(goalId) {
    if (!window.modal) return;

    const goal = this.goals.find(g => g.id === goalId);
    if (!goal) return;

    window.modal.showConfirm(
      `Delete goal "${goal.title}"? This action cannot be undone.`,
      () => {
        this.goals = this.goals.filter(g => g.id !== goalId);
        this.saveGoals();
        this.updateDisplay();
        this.showSuccess('Goal deleted successfully!');
      }
    );
  }

  editGoal(goalId) {
    const goal = this.goals.find(g => g.id === goalId);
    if (!goal || !window.modal) return;

    const content = `
      <div class="max-w-2xl mx-auto">
        <h3 class="text-lg font-semibold mb-4">Edit Goal</h3>
        <div class="space-y-4">
          <input type="text" id="edit-goal-title" value="${goal.title}" 
                 class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">
          <textarea id="edit-goal-description" rows="3" 
                    class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">${goal.description}</textarea>
          <div class="grid grid-cols-2 gap-3">
            <select id="edit-goal-category" class="p-3 bg-gray-700 rounded-lg">
              <option value="personal" ${goal.category === 'personal' ? 'selected' : ''}>🏠 Personal</option>
              <option value="career" ${goal.category === 'career' ? 'selected' : ''}>💼 Career</option>
              <option value="health" ${goal.category === 'health' ? 'selected' : ''}>💚 Health</option>
              <option value="financial" ${goal.category === 'financial' ? 'selected' : ''}>💰 Financial</option>
              <option value="education" ${goal.category === 'education' ? 'selected' : ''}>🎓 Education</option>
              <option value="creative" ${goal.category === 'creative' ? 'selected' : ''}>🎨 Creative</option>
            </select>
            <input type="date" id="edit-goal-deadline" value="${goal.deadline.split('T')[0]}" 
                   class="p-3 bg-gray-700 rounded-lg">
          </div>
          <div class="grid grid-cols-3 gap-3">
            <input type="number" id="edit-goal-target" value="${goal.target || ''}" placeholder="Target..." 
                   class="p-3 bg-gray-700 rounded-lg">
            <input type="number" id="edit-goal-current" value="${goal.current}" placeholder="Current..." 
                   class="p-3 bg-gray-700 rounded-lg">
            <input type="text" id="edit-goal-unit" value="${goal.unit}" placeholder="Unit..." 
                   class="p-3 bg-gray-700 rounded-lg">
          </div>
          <div class="flex space-x-3">
            <button id="save-goal" class="flex-1 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg transition">
              Save Changes
            </button>
            <button class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#save-goal').addEventListener('click', () => {
      const newTitle = modal.querySelector('#edit-goal-title').value.trim();
      const newDescription = modal.querySelector('#edit-goal-description').value.trim();
      const newCategory = modal.querySelector('#edit-goal-category').value;
      const newDeadline = modal.querySelector('#edit-goal-deadline').value;
      const newTarget = parseInt(modal.querySelector('#edit-goal-target').value) || null;
      const newCurrent = parseInt(modal.querySelector('#edit-goal-current').value) || 0;
      const newUnit = modal.querySelector('#edit-goal-unit').value.trim();

      if (!newTitle || !newDeadline) {
        this.showError('Title and deadline are required');
        return;
      }

      goal.title = newTitle;
      goal.description = newDescription;
      goal.category = newCategory;
      goal.deadline = new Date(newDeadline).toISOString();
      goal.target = newTarget;
      goal.unit = newUnit;
      goal.updated = new Date().toISOString();

      // Update progress if changed
      if (newCurrent !== goal.current) {
        this.updateGoal(goalId, newCurrent);
      }

      this.saveGoals();
      this.updateDisplay();
      window.modal.closeModal();
      this.showSuccess('Goal updated successfully!');
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  updateDisplay() {
    this.updateStatistics();
    this.updateActiveGoals();
    this.updateGoalHistory();
  }

  updateStatistics() {
    const activeGoals = this.goals.filter(goal => goal.status === 'active');
    const completedGoals = this.goals.filter(goal => goal.status === 'completed');
    const successRate = this.goals.length > 0 ? Math.round((completedGoals.length / this.goals.length) * 100) : 0;

    document.getElementById('goals-completed').textContent = completedGoals.length;
    document.getElementById('goals-active').textContent = activeGoals.length;
    document.getElementById('goals-success-rate').textContent = successRate + '%';
  }

  updateActiveGoals() {
    const container = document.getElementById('active-goals-list');
    if (!container) return;

    const activeGoals = this.goals.filter(goal => goal.status === 'active');

    if (activeGoals.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8 col-span-full">
          No active goals yet. Create your first goal above!
        </div>
      `;
      return;
    }

    container.innerHTML = activeGoals.map(goal => {
      const progress = goal.target ? Math.min((goal.current / goal.target) * 100, 100) : 0;
      const daysLeft = Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24));
      const isOverdue = daysLeft < 0;

      return `
        <div class="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors">
          <div class="flex items-start justify-between mb-3">
            <div class="flex-1">
              <h4 class="font-semibold mb-1">${goal.title}</h4>
              ${goal.description ? `<p class="text-sm text-gray-400">${goal.description}</p>` : ''}
            </div>
            <div class="flex space-x-1 ml-2">
              <button onclick="window.goalsManager.editGoal('${goal.id}')" 
                      class="p-1 text-gray-400 hover:text-blue-400 transition-colors" title="Edit">
                <i class="fas fa-edit text-sm"></i>
              </button>
              <button onclick="window.goalsManager.deleteGoal('${goal.id}')" 
                      class="p-1 text-gray-400 hover:text-red-400 transition-colors" title="Delete">
                <i class="fas fa-trash text-sm"></i>
              </button>
            </div>
          </div>
          
          ${goal.target ? `
            <div class="mb-3">
              <div class="flex justify-between text-sm mb-1">
                <span>${goal.current} / ${goal.target} ${goal.unit}</span>
                <span>${Math.round(progress)}%</span>
              </div>
              <div class="w-full bg-gray-600 rounded-full h-2">
                <div class="bg-blue-500 h-2 rounded-full" style="width: ${progress}%"></div>
              </div>
            </div>
          ` : ''}
          
          <div class="flex items-center justify-between text-xs">
            <span class="bg-purple-600 px-2 py-1 rounded">${goal.category}</span>
            <span class="${isOverdue ? 'text-red-400' : 'text-gray-400'}">
              ${isOverdue ? 'Overdue' : daysLeft === 0 ? 'Due today' : `${daysLeft} days left`}
            </span>
          </div>
          
          ${goal.target ? `
            <div class="mt-3 flex space-x-2">
              <button onclick="window.goalsManager.updateGoal('${goal.id}', ${goal.current + 1})" 
                      class="flex-1 bg-green-600 hover:bg-green-700 py-1 px-2 rounded text-xs transition">
                +1 ${goal.unit}
              </button>
              <button onclick="window.goalsManager.showUpdateModal('${goal.id}')" 
                      class="flex-1 bg-blue-600 hover:bg-blue-700 py-1 px-2 rounded text-xs transition">
                Update
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  updateGoalHistory() {
    const container = document.getElementById('goal-history-list');
    if (!container) return;

    const completedGoals = this.goals.filter(goal => goal.status === 'completed');

    if (completedGoals.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8">
          No completed goals yet. Keep working towards your active goals!
        </div>
      `;
      return;
    }

    container.innerHTML = completedGoals.map(goal => {
      const completedDate = new Date(goal.completedAt).toLocaleDateString();
      const duration = Math.ceil((new Date(goal.completedAt) - new Date(goal.created)) / (1000 * 60 * 60 * 24));

      return `
        <div class="bg-gray-700 rounded-lg p-4">
          <div class="flex items-center justify-between">
            <div class="flex-1">
              <h4 class="font-semibold text-green-400">${goal.title}</h4>
              ${goal.description ? `<p class="text-sm text-gray-400 mt-1">${goal.description}</p>` : ''}
              <div class="flex items-center space-x-3 mt-2 text-xs">
                <span class="bg-green-600 px-2 py-1 rounded">✓ Completed</span>
                <span class="bg-purple-600 px-2 py-1 rounded">${goal.category}</span>
                <span class="text-gray-400">Completed in ${duration} days</span>
              </div>
            </div>
            <div class="text-right">
              <div class="text-sm font-medium">${goal.current} ${goal.unit}</div>
              <div class="text-xs text-gray-400">${completedDate}</div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  showUpdateModal(goalId) {
    const goal = this.goals.find(g => g.id === goalId);
    if (!goal || !window.modal) return;

    const content = `
      <div class="max-w-md mx-auto">
        <h3 class="text-lg font-semibold mb-4">Update Goal Progress</h3>
        <div class="space-y-4">
          <div class="text-center">
            <div class="text-2xl font-bold">${goal.title}</div>
            <div class="text-gray-400">Current: ${goal.current} ${goal.unit}</div>
            ${goal.target ? `<div class="text-gray-400">Target: ${goal.target} ${goal.unit}</div>` : ''}
          </div>
          <input type="number" id="new-progress" value="${goal.current}" min="0" 
                 class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">
          <div class="flex space-x-3">
            <button id="update-progress" class="flex-1 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg transition">
              Update Progress
            </button>
            <button class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#update-progress').addEventListener('click', () => {
      const newProgress = parseInt(modal.querySelector('#new-progress').value) || 0;
      this.updateGoal(goalId, newProgress);
      window.modal.closeModal();
      this.showSuccess('Goal progress updated!');
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });

    modal.querySelector('#new-progress').focus();
  }

  applyTemplate(templateType) {
    const templates = {
      fitness: {
        title: 'Fitness Goal',
        description: 'Improve physical health and fitness',
        category: 'health',
        target: 30,
        unit: 'workouts'
      },
      learning: {
        title: 'Learning Goal',
        description: 'Acquire new knowledge and skills',
        category: 'education',
        target: 20,
        unit: 'hours'
      },
      productivity: {
        title: 'Productivity Goal',
        description: 'Increase daily productivity',
        category: 'personal',
        target: 100,
        unit: 'tasks'
      },
      savings: {
        title: 'Savings Goal',
        description: 'Build financial security',
        category: 'financial',
        target: 1000,
        unit: 'dollars'
      },
      habit: {
        title: 'Habit Building',
        description: 'Develop a positive daily habit',
        category: 'personal',
        target: 30,
        unit: 'days'
      }
    };

    const template = templates[templateType];
    if (!template) return;

    document.getElementById('goal-title').value = template.title;
    document.getElementById('goal-description').value = template.description;
    document.getElementById('goal-category').value = template.category;
    document.getElementById('goal-target').value = template.target;
    document.getElementById('goal-unit').value = template.unit;

    this.showInfo(`Applied ${templateType} template!`);
  }

  updateDeadlineField(timeframe) {
    const deadlineField = document.getElementById('goal-deadline');
    if (!deadlineField || timeframe === 'custom') return;

    const today = new Date();
    const futureDate = new Date(today);

    switch (timeframe) {
      case '30':
        futureDate.setDate(today.getDate() + 30);
        break;
      case '90':
        futureDate.setDate(today.getDate() + 90);
        break;
      case '180':
        futureDate.setDate(today.getDate() + 180);
        break;
      case '365':
        futureDate.setDate(today.getDate() + 365);
        break;
    }

    deadlineField.value = futureDate.toISOString().split('T')[0];
  }

  shareAchievement(goal) {
    const message = `🎉 Just achieved my goal: "${goal.title}"! Completed ${goal.current} ${goal.unit} 💪`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Goal Achievement',
        text: message
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(message).then(() => {
        this.showSuccess('Achievement copied to clipboard!');
      });
    }
  }

  clearForm() {
    document.getElementById('goal-title').value = '';
    document.getElementById('goal-description').value = '';
    document.getElementById('goal-category').value = 'personal';
    document.getElementById('goal-timeframe').value = '90';
    document.getElementById('goal-deadline').value = '';
    document.getElementById('goal-target').value = '';
    document.getElementById('goal-unit').value = '';
  }

  loadGoals() {
    try {
      const saved = localStorage.getItem('todo-goals');
      if (saved) {
        this.goals = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Error loading goals:', error);
      this.goals = [];
    }
  }

  saveGoals() {
    try {
      localStorage.setItem('todo-goals', JSON.stringify(this.goals));
    } catch (error) {
      console.error('Error saving goals:', error);
    }
  }

  generateId() {
    return 'goal_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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

// Initialize goals manager
window.goalsManager = new GoalsManager();
