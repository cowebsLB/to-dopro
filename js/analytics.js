/**
 * Analytics Page Module
 * Provides detailed productivity analytics and insights
 */

class AnalyticsPage {
  constructor() {
    this.charts = {};
  }

  init() {
    this.createAnalyticsUI();
    this.initializeCharts();
    this.bindEvents();
    this.loadAnalytics();
  }

  createAnalyticsUI() {
    const analyticsSection = document.getElementById('analytics');
    if (!analyticsSection) return;

    analyticsSection.innerHTML = `
      <div class="analytics-container">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Total Tasks</p>
                <p id="analytics-total" class="text-2xl font-bold">0</p>
              </div>
              <i class="fas fa-tasks text-blue-500 text-2xl"></i>
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Completion Rate</p>
                <p id="analytics-completion" class="text-2xl font-bold">0%</p>
              </div>
              <i class="fas fa-percentage text-green-500 text-2xl"></i>
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Avg. per Day</p>
                <p id="analytics-daily" class="text-2xl font-bold">0</p>
              </div>
              <i class="fas fa-calendar-day text-purple-500 text-2xl"></i>
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Current Streak</p>
                <p id="analytics-streak" class="text-2xl font-bold">0</p>
              </div>
              <i class="fas fa-fire text-orange-500 text-2xl"></i>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div class="bg-gray-800 rounded-lg p-6">
            <h4 class="text-lg font-semibold mb-4">Daily Completion Trend</h4>
            <canvas id="daily-completion-chart" width="400" height="200"></canvas>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <h4 class="text-lg font-semibold mb-4">Priority Distribution</h4>
            <canvas id="priority-distribution-chart" width="400" height="200"></canvas>
          </div>
        </div>

        <div class="bg-gray-800 rounded-lg p-6">
          <h4 class="text-lg font-semibold mb-4">Productivity Insights</h4>
          <div id="insights-list" class="space-y-3">
            <!-- Insights will be populated here -->
          </div>
        </div>
      </div>
    `;
  }

  initializeCharts() {
    // Charts will be initialized when data is loaded
  }

  bindEvents() {
    // Analytics-specific events can be bound here
  }

  loadAnalytics() {
    if (!window.taskManager) return;

    const todos = window.taskManager.tasks;
    this.updateMetrics(todos);
    this.updateCharts(todos);
    this.generateInsights(todos);
  }

  updateMetrics(todos) {
    const total = todos.length;
    const completed = todos.filter(task => task.completed).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Calculate average tasks per day
    const oldestTask = todos.reduce((oldest, task) => {
      const taskDate = new Date(task.created);
      return !oldest || taskDate < oldest ? taskDate : oldest;
    }, null);

    const daysDiff = oldestTask ? Math.max(1, Math.ceil((Date.now() - oldestTask.getTime()) / (1000 * 60 * 60 * 24))) : 1;
    const avgPerDay = Math.round(total / daysDiff);

    // Calculate current streak
    const streak = this.calculateStreak(todos);

    this.updateElement('analytics-total', total);
    this.updateElement('analytics-completion', `${completionRate}%`);
    this.updateElement('analytics-daily', avgPerDay);
    this.updateElement('analytics-streak', streak);
  }

  updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  updateCharts(todos) {
    this.updateDailyCompletionChart(todos);
    this.updatePriorityChart(todos);
  }

  updateDailyCompletionChart(todos) {
    const canvas = document.getElementById('daily-completion-chart');
    if (!canvas || !window.Chart) return;

    const dailyData = this.getDailyCompletionData(todos);

    if (this.charts.dailyCompletion) {
      this.charts.dailyCompletion.destroy();
    }

    const ctx = canvas.getContext('2d');
    this.charts.dailyCompletion = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dailyData.labels,
        datasets: [{
          label: 'Tasks Completed',
          data: dailyData.data,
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
            }
          },
          x: {
            ticks: {
              color: '#9ca3af'
            }
          }
        }
      }
    });
  }

  updatePriorityChart(todos) {
    const canvas = document.getElementById('priority-distribution-chart');
    if (!canvas || !window.Chart) return;

    const priorityData = this.getPriorityData(todos);

    if (this.charts.priority) {
      this.charts.priority.destroy();
    }

    const ctx = canvas.getContext('2d');
    this.charts.priority = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: priorityData.labels,
        datasets: [{
          data: priorityData.data,
          backgroundColor: ['#ef4444', '#f59e0b', '#10b981'],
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
              color: '#9ca3af'
            }
          }
        }
      }
    });
  }

  getDailyCompletionData(todos) {
    const last7Days = [];
    const labels = [];
    const data = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));

      const completedOnDate = todos.filter(task => {
        if (!task.completedAt) return false;
        const completedDate = new Date(task.completedAt).toISOString().split('T')[0];
        return completedDate === dateStr;
      }).length;

      data.push(completedOnDate);
    }

    return { labels, data };
  }

  getPriorityData(todos) {
    const priorities = { high: 0, medium: 0, low: 0 };

    todos.forEach(task => {
      const priority = task.priority || 'medium';
      if (priorities.hasOwnProperty(priority)) {
        priorities[priority]++;
      }
    });

    return {
      labels: ['High', 'Medium', 'Low'],
      data: [priorities.high, priorities.medium, priorities.low]
    };
  }

  calculateStreak(todos) {
    const completedTasks = todos
      .filter(task => task.completed && task.completedAt)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

    if (completedTasks.length === 0) return 0;

    let streak = 0;
    const today = new Date().toDateString();
    let checkDate = new Date();

    for (let i = 0; i < completedTasks.length; i++) {
      const taskDate = new Date(completedTasks[i].completedAt).toDateString();
      const expectedDate = checkDate.toDateString();

      if (taskDate === expectedDate) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (taskDate < expectedDate) {
        // Gap in dates, check if it's the previous day
        checkDate.setDate(checkDate.getDate() - 1);
        if (taskDate === checkDate.toDateString()) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      } else {
        break;
      }
    }

    return streak;
  }

  generateInsights(todos) {
    const insights = [];
    const total = todos.length;
    const completed = todos.filter(task => task.completed).length;
    const completionRate = total > 0 ? (completed / total) * 100 : 0;

    if (completionRate > 80) {
      insights.push({ type: 'success', text: 'Excellent! You have a high completion rate.' });
    } else if (completionRate < 50) {
      insights.push({ type: 'warning', text: 'Consider focusing on completing more tasks.' });
    }

    const overdue = todos.filter(task => !task.completed && task.dueDate && new Date(task.dueDate) < new Date()).length;
    if (overdue > 0) {
      insights.push({ type: 'warning', text: `You have ${overdue} overdue task${overdue > 1 ? 's' : ''}.` });
    }

    const highPriority = todos.filter(task => task.priority === 'high' && !task.completed).length;
    if (highPriority > 0) {
      insights.push({ type: 'info', text: `You have ${highPriority} high-priority task${highPriority > 1 ? 's' : ''} pending.` });
    }

    const insightsContainer = document.getElementById('insights-list');
    if (insightsContainer) {
      insightsContainer.innerHTML = insights.map(insight => `
        <div class="flex items-start space-x-3 p-3 rounded-lg ${
          insight.type === 'success' ? 'bg-green-900/20 border border-green-700' :
          insight.type === 'warning' ? 'bg-yellow-900/20 border border-yellow-700' :
          'bg-blue-900/20 border border-blue-700'
        }">
          <i class="fas ${
            insight.type === 'success' ? 'fa-check-circle text-green-500' :
            insight.type === 'warning' ? 'fa-exclamation-triangle text-yellow-500' :
            'fa-info-circle text-blue-500'
          } mt-0.5"></i>
          <span class="text-sm">${insight.text}</span>
        </div>
      `).join('');
    }
  }
}

// Initialize analytics page when navigation loads it
window.analytics = new AnalyticsPage();

// Auto-initialize if we're on the analytics section
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.location.hash === '#analytics') {
      window.analytics.init();
    }
  });
} else {
  if (window.location.hash === '#analytics') {
    window.analytics.init();
  }
}
