/**
 * Dashboard Management
 * Handles dashboard statistics, charts, and quick actions
 */

class DashboardManager {
  constructor() {
    this.charts = {};
    this.isInitialized = false;
    this.bindEvents();
  }

  bindEvents() {
    // Quick action buttons
    const quickAdd = document.getElementById('quick-add');
    const quickClear = document.getElementById('quick-clear');
    const quickBulk = document.getElementById('quick-bulk');
    const quickExport = document.getElementById('quick-export');

    if (quickAdd) {
      quickAdd.addEventListener('click', () => this.quickAddTask());
    }
    if (quickClear) {
      quickClear.addEventListener('click', () => this.quickClearCompleted());
    }
    if (quickBulk) {
      quickBulk.addEventListener('click', () => this.openBulkActions());
    }
    if (quickExport) {
      quickExport.addEventListener('click', () => this.quickExport());
    }
  }

  init() {
    if (this.isInitialized) {
      this.updateStats();
      this.updateCharts();
      return;
    }

    this.updateStats();
    this.initCharts();
    this.isInitialized = true;
  }

  updateStats() {
    if (!window.taskManager) return;

    const tasks = window.taskManager.getTasks();
    const completed = tasks.filter(task => task.completed).length;
    const overdue = tasks.filter(task => {
      return !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
    }).length;

    // Calculate streak (simplified - days with completed tasks)
    const streak = this.calculateStreak(tasks);

    // Update stat displays
    this.updateStatElement('dash-total', tasks.length);
    this.updateStatElement('dash-completed', completed);
    this.updateStatElement('dash-overdue', overdue);
    this.updateStatElement('dash-streak', streak);
  }

  updateStatElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
      // Animate number change
      const currentValue = parseInt(element.textContent) || 0;
      this.animateNumber(element, currentValue, value, 500);
    }
  }

  animateNumber(element, start, end, duration) {
    const startTime = Date.now();
    const updateNumber = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * easeProgress);
      
      element.textContent = current;
      
      if (progress < 1) {
        requestAnimationFrame(updateNumber);
      }
    };
    
    requestAnimationFrame(updateNumber);
  }

  calculateStreak(tasks) {
    // Simple streak calculation - consecutive days with completed tasks
    const completedTasks = tasks.filter(task => task.completed);
    if (completedTasks.length === 0) return 0;

    // Get unique completion dates, sorted newest first
    const completionDates = [...new Set(
      completedTasks
        .map(task => task.completedAt || task.created)
        .map(date => new Date(date).toDateString())
    )].sort((a, b) => new Date(b) - new Date(a));

    let streak = 0;
    const today = new Date().toDateString();
    
    for (let i = 0; i < completionDates.length; i++) {
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() - i);
      
      if (completionDates[i] === expectedDate.toDateString()) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  initCharts() {
    this.initCompletionChart();
    this.initPriorityChart();
  }

  initCompletionChart() {
    const canvas = document.getElementById('completion-chart');
    if (!canvas || !window.Chart) return;

    const ctx = canvas.getContext('2d');
    
    // Generate last 7 days of data
    const labels = [];
    const data = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
      
      // Mock data - in real app, calculate from actual task completion data
      data.push(Math.floor(Math.random() * 10) + 1);
    }

    this.charts.completion = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Tasks Completed',
          data: data,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: '#9ca3af'
            },
            grid: {
              color: 'rgba(156, 163, 175, 0.1)'
            }
          },
          x: {
            ticks: {
              color: '#9ca3af'
            },
            grid: {
              color: 'rgba(156, 163, 175, 0.1)'
            }
          }
        },
        elements: {
          point: {
            radius: 4,
            hoverRadius: 6
          }
        }
      }
    });
  }

  initPriorityChart() {
    const canvas = document.getElementById('priority-chart');
    if (!canvas || !window.Chart) return;

    const ctx = canvas.getContext('2d');
    
    // Get priority distribution from tasks
    const tasks = window.taskManager ? window.taskManager.getTasks() : [];
    const priorities = { high: 0, medium: 0, low: 0 };
    
    tasks.forEach(task => {
      if (!task.completed) {
        priorities[task.priority || 'medium']++;
      }
    });

    this.charts.priority = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['High Priority', 'Medium Priority', 'Low Priority'],
        datasets: [{
          data: [priorities.high, priorities.medium, priorities.low],
          backgroundColor: [
            '#ef4444', // Red for high
            '#f59e0b', // Yellow for medium
            '#10b981'  // Green for low
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#9ca3af',
              padding: 20
            }
          }
        },
        cutout: '60%'
      }
    });
  }

  updateCharts() {
    // Update completion chart with real data
    if (this.charts.completion && window.taskManager) {
      // In a real implementation, this would calculate actual completion data
      // For now, we'll update with current stats
      this.charts.completion.update();
    }

    // Update priority chart with current task distribution
    if (this.charts.priority && window.taskManager) {
      const tasks = window.taskManager.getTasks();
      const priorities = { high: 0, medium: 0, low: 0 };
      
      tasks.forEach(task => {
        if (!task.completed) {
          priorities[task.priority || 'medium']++;
        }
      });

      this.charts.priority.data.datasets[0].data = [
        priorities.high,
        priorities.medium,
        priorities.low
      ];
      this.charts.priority.update();
    }
  }

  quickAddTask() {
    // Navigate to tasks section and focus on input
    if (window.navigation) {
      window.navigation.navigateTo('tasks');
      
      // Focus on task input after navigation
      setTimeout(() => {
        const taskInput = document.getElementById('todo-input');
        if (taskInput) {
          taskInput.focus();
        }
      }, 100);
    }
  }

  quickClearCompleted() {
    if (!window.taskManager) return;

    const completedTasks = window.taskManager.getTasks().filter(task => task.completed);
    
    if (completedTasks.length === 0) {
      if (window.utils && window.utils.showToast) {
        window.utils.showToast('No completed tasks to clear', 'info');
      }
      return;
    }

    // Confirm before clearing
    if (confirm(`Clear ${completedTasks.length} completed task(s)?`)) {
      window.taskManager.clearCompleted();
      this.updateStats();
      this.updateCharts();
      
      if (window.utils && window.utils.showToast) {
        window.utils.showToast(`Cleared ${completedTasks.length} completed tasks`, 'success');
      }
    }
  }

  openBulkActions() {
    // Navigate to tasks section and trigger bulk actions
    if (window.navigation) {
      window.navigation.navigateTo('tasks');
      
      // Trigger bulk actions after navigation
      setTimeout(() => {
        const bulkBtn = document.getElementById('bulk-actions');
        if (bulkBtn) {
          bulkBtn.click();
        }
      }, 100);
    }
  }

  quickExport() {
    if (window.exportManager) {
      window.exportManager.exportJSON();
    } else {
      if (window.utils && window.utils.showToast) {
        window.utils.showToast('Export functionality not available', 'error');
      }
    }
  }

  // Update dashboard when tasks change
  onTasksChanged() {
    this.updateStats();
    this.updateCharts();
  }

  // Refresh dashboard data
  refresh() {
    this.updateStats();
    this.updateCharts();
  }

  // Get dashboard summary for other components
  getSummary() {
    if (!window.taskManager) return null;

    const tasks = window.taskManager.getTasks();
    return {
      total: tasks.length,
      completed: tasks.filter(task => task.completed).length,
      overdue: tasks.filter(task => {
        return !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
      }).length,
      streak: this.calculateStreak(tasks)
    };
  }
}

// Initialize dashboard manager
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new DashboardManager();
  });
} else {
  window.dashboard = new DashboardManager();
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardManager;
}
