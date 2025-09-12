/**
 * Analytics Page Module
 * Provides detailed productivity analytics and insights
 */

class AnalyticsPage {
  constructor() {
    this.charts = {};
  }

  init() {
    // Always destroy existing charts and rebuild UI to avoid stale DOM causing resize loops
    try { Object.values(this.charts || {}).forEach(ch => { try { ch.destroy(); } catch(_){} }); } catch(_) {}
    this.charts = {};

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
              ${window.icons?.toHTML?.('general', { class: 'w-6 h-6 text-blue-400' }) || ''}
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Completion Rate</p>
                <p id="analytics-completion" class="text-2xl font-bold">0%</p>
              </div>
              ${window.icons?.toHTML?.('finance', { class: 'w-6 h-6 text-green-400' }) || ''}
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Avg. per Day</p>
                <p id="analytics-daily" class="text-2xl font-bold">0</p>
              </div>
              ${window.icons?.toHTML?.('calendarPlus', { class: 'w-6 h-6 text-purple-400' }) || ''}
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Current Streak</p>
                <p id="analytics-streak" class="text-2xl font-bold">0</p>
              </div>
              ${window.icons?.toHTML?.('share', { class: 'w-6 h-6 text-orange-400' }) || ''}
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div class="bg-gray-800 rounded-lg p-6">
            <h4 class="text-lg font-semibold mb-4">Daily Completions (7 days)</h4>
            <div class="relative" style="height: 140px; overflow: hidden;">
              <svg id="daily-sparkline" width="600" height="120" viewBox="0 0 600 120" preserveAspectRatio="none" class="w-full"></svg>
            </div>
          </div>
          <div class="bg-gray-800 rounded-lg p-6">
            <h4 class="text-lg font-semibold mb-4">Priority Distribution</h4>
            <div class="chart-wrapper">
              <canvas id="priority-distribution-chart" class="w-full h-full"></canvas>
            </div>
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
    // Defensive: if charts exist from a previous render, destroy them
    Object.values(this.charts).forEach(ch => { try { ch.destroy(); } catch(_){} });
    this.charts = {};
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
    this.renderDailySparkline(todos);
    this.updatePriorityChart(todos);
  }

  renderDailySparkline(todos) {
    const svg = document.getElementById('daily-sparkline');
    if (!svg) return;

    const { data } = this.getDailyCompletionData(todos);
    const width = 600; // matches SVG width
    const height = 120; // matches SVG height
    const padding = 8;
    const n = data.length;
    const max = Math.max(1, ...data);

    // Build points
    const stepX = (width - padding * 2) / Math.max(1, n - 1);
    const points = data.map((v, i) => {
      const x = padding + i * stepX;
      const y = height - padding - (v / max) * (height - padding * 2);
      return [x, y];
    });

    const pathD = points.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(' ');
    const areaD = `${pathD} L ${padding + (n - 1) * stepX} ${height - padding} L ${padding} ${height - padding} Z`;

    // Simple grid lines (optional)
    const gridY = [0.25, 0.5, 0.75].map(frac => {
      const y = height - padding - frac * (height - padding * 2);
      return `<line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="#374151" stroke-width="1" opacity="0.6" />`;
    }).join('');

    const circles = points.map(([x,y], i) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#3b82f6" opacity="0.9"><title>Day ${i+1}: ${data[i]}</title></circle>`).join('');

    svg.innerHTML = `
      <rect x="0" y="0" width="${width}" height="${height}" fill="transparent" />
      ${gridY}
      <path d="${areaD}" fill="rgba(59, 130, 246, 0.15)" />
      <path d="${pathD}" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      ${circles}
    `;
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
        // Normalize completion field across data shapes
        const ts = task.completedAt || task.completed;
        if (!ts) return false;
        const completedDate = new Date(ts).toISOString().split('T')[0];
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
      .map(t => ({ ...t, _completedTs: t.completedAt || t.completed }))
      .filter(task => task.completed && task._completedTs)
      .sort((a, b) => new Date(b._completedTs) - new Date(a._completedTs));

    if (completedTasks.length === 0) return 0;

    let streak = 0;
    const today = new Date().toDateString();
    let checkDate = new Date();

    for (let i = 0; i < completedTasks.length; i++) {
  const taskDate = new Date(completedTasks[i]._completedTs).toDateString();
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
          ${
            insight.type === 'success' ? window.icons?.toHTML?.('check', { class: 'w-5 h-5 text-green-400 mt-0.5' }) :
            insight.type === 'warning' ? window.icons?.toHTML?.('warning', { class: 'w-5 h-5 text-yellow-400 mt-0.5' }) :
            window.icons?.toHTML?.('info', { class: 'w-5 h-5 text-blue-400 mt-0.5' })
          }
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
