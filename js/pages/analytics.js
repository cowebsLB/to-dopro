/**
 * Analytics Page Module
 * Provides detailed productivity analytics and insights
 */

class AnalyticsPage {
  constructor() {
    this.charts = {};
    this.currentPeriod = 30;
    this.isInitialized = false;
  }

  init() {
    // Prevent multiple initializations
    if (this.isInitialized) {
      this.loadAnalytics();
      return;
    }

    this.createAnalyticsUI();
    this.initializeCharts();
    this.bindEvents();
    this.loadAnalytics();
    this.isInitialized = true;
  }

  createAnalyticsUI() {
    const analyticsSection = document.getElementById('analytics');
    analyticsSection.innerHTML = `
      <div class="max-w-7xl mx-auto space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 class="text-3xl font-bold text-white">Analytics</h1>
            <p class="text-gray-400 mt-1">Deep insights into your productivity patterns</p>
          </div>
          <div class="flex gap-2">
            <select id="analytics-period" class="bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600">
              <option value="7">Last 7 Days</option>
              <option value="30" selected>Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="365">Last Year</option>
            </select>
            <button id="export-analytics" class="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition">
              <i class="fas fa-download mr-2"></i>Export Report
            </button>
          </div>
        </div>

        <!-- Key Metrics -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div class="bg-gray-800 rounded-xl p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Completion Rate</p>
                <p class="text-3xl font-bold text-green-400" id="completion-rate">--</p>
              </div>
              <div class="bg-green-500/20 p-3 rounded-lg">
                <i class="fas fa-chart-line text-green-400 text-xl"></i>
              </div>
            </div>
            <p class="text-gray-400 text-sm mt-2" id="completion-trend">--</p>
          </div>

          <div class="bg-gray-800 rounded-xl p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Average Daily Tasks</p>
                <p class="text-3xl font-bold text-blue-400" id="daily-average">--</p>
              </div>
              <div class="bg-blue-500/20 p-3 rounded-lg">
                <i class="fas fa-tasks text-blue-400 text-xl"></i>
              </div>
            </div>
            <p class="text-gray-400 text-sm mt-2" id="daily-trend">--</p>
          </div>

          <div class="bg-gray-800 rounded-xl p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Current Streak</p>
                <p class="text-3xl font-bold text-purple-400" id="current-streak">--</p>
              </div>
              <div class="bg-purple-500/20 p-3 rounded-lg">
                <i class="fas fa-fire text-purple-400 text-xl"></i>
              </div>
            </div>
            <p class="text-gray-400 text-sm mt-2" id="streak-info">--</p>
          </div>

          <div class="bg-gray-800 rounded-xl p-6">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-gray-400 text-sm">Overdue Rate</p>
                <p class="text-3xl font-bold text-red-400" id="overdue-rate">--</p>
              </div>
              <div class="bg-red-500/20 p-3 rounded-lg">
                <i class="fas fa-exclamation-triangle text-red-400 text-xl"></i>
              </div>
            </div>
            <p class="text-gray-400 text-sm mt-2" id="overdue-trend">--</p>
          </div>
        </div>

        <!-- Charts Row 1 -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-gray-800 rounded-xl p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Completion Trend</h3>
            <div class="chart-container">
              <canvas id="completion-trend-chart"></canvas>
            </div>
          </div>

          <div class="bg-gray-800 rounded-xl p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Tasks by Priority</h3>
            <div class="chart-container">
              <canvas id="priority-breakdown-chart"></canvas>
            </div>
          </div>
        </div>

        <!-- Charts Row 2 -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-gray-800 rounded-xl p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Tasks by Category</h3>
            <div class="chart-container">
              <canvas id="category-distribution-chart"></canvas>
            </div>
          </div>

          <div class="bg-gray-800 rounded-xl p-6">
            <h3 class="text-lg font-semibold text-white mb-4">Weekly Activity Heatmap</h3>
            <div id="activity-heatmap" class="h-64 overflow-auto"></div>
          </div>
        </div>

        <!-- Insights -->
        <div class="bg-gray-800 rounded-xl p-6">
          <h3 class="text-lg font-semibold text-white mb-4">Productivity Insights</h3>
          <div id="insights-container" class="space-y-3">
            <div class="flex items-start gap-3 p-3 bg-gray-700 rounded-lg">
              <i class="fas fa-lightbulb text-yellow-400 mt-1"></i>
              <div>
                <p class="text-white font-medium">Loading insights...</p>
                <p class="text-gray-400 text-sm">Analyzing your productivity patterns</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  initializeCharts() {
    if (!window.Chart) return;

    // Completion Trend Chart
    const completionCtx = document.getElementById('completion-trend-chart');
    if (completionCtx) {
      this.charts.completion = new Chart(completionCtx.getContext('2d'), {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Tasks Completed',
            data: [],
            borderColor: 'rgb(34, 197, 94)',
            backgroundColor: 'rgba(34, 197, 94, 0.1)',
            tension: 0.4,
            fill: true
          }, {
            label: 'Tasks Created',
            data: [],
            borderColor: 'rgb(59, 130, 246)',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4,
            fill: false
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: 'white' }
            }
          },
          scales: {
            x: { 
              ticks: { color: 'rgb(156, 163, 175)' },
              grid: { color: 'rgba(156, 163, 175, 0.1)' }
            },
            y: { 
              ticks: { color: 'rgb(156, 163, 175)' },
              grid: { color: 'rgba(156, 163, 175, 0.1)' }
            }
          }
        }
      });
    }

    // Priority Breakdown Chart
    const priorityCtx = document.getElementById('priority-breakdown-chart');
    if (priorityCtx) {
      this.charts.priority = new Chart(priorityCtx.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['High Priority', 'Medium Priority', 'Low Priority', 'No Priority'],
          datasets: [{
            data: [0, 0, 0, 0],
            backgroundColor: [
              'rgb(239, 68, 68)',
              'rgb(245, 158, 11)',
              'rgb(34, 197, 94)',
              'rgb(156, 163, 175)'
            ]
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: 'white' }
            }
          }
        }
      });
    }

    // Category Distribution Chart
    const categoryCtx = document.getElementById('category-distribution-chart');
    if (categoryCtx) {
      this.charts.category = new Chart(categoryCtx.getContext('2d'), {
        type: 'bar',
        data: {
          labels: [],
          datasets: [{
            label: 'Tasks',
            data: [],
            backgroundColor: 'rgba(59, 130, 246, 0.8)',
            borderColor: 'rgb(59, 130, 246)',
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: 'white' }
            }
          },
          scales: {
            x: { 
              ticks: { color: 'rgb(156, 163, 175)' },
              grid: { color: 'rgba(156, 163, 175, 0.1)' }
            },
            y: { 
              ticks: { color: 'rgb(156, 163, 175)' },
              grid: { color: 'rgba(156, 163, 175, 0.1)' }
            }
          }
        }
      });
    }
  }

  bindEvents() {
    const periodSelect = document.getElementById('analytics-period');
    if (periodSelect) {
      periodSelect.addEventListener('change', (e) => {
        this.currentPeriod = parseInt(e.target.value);
        this.loadAnalytics();
      });
    }

    const exportBtn = document.getElementById('export-analytics');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        this.exportAnalytics();
      });
    }
  }

  loadAnalytics() {
    const todos = this.getTasks();
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - (this.currentPeriod * 24 * 60 * 60 * 1000));

    const filteredTodos = todos.filter(todo => {
      const createdDate = new Date(todo.created || todo.dateCreated || Date.now());
      return createdDate >= startDate && createdDate <= endDate;
    });

    this.updateMetrics(filteredTodos);
    this.updateCharts(filteredTodos);
    this.generateInsights(filteredTodos);
  }

  getTasks() {
    // Try multiple storage keys for compatibility
    const storageKeys = ['todos', 'todopro_tasks', 'tasks'];
    for (const key of storageKeys) {
      const data = localStorage.getItem(key);
      if (data) {
        try {
          return JSON.parse(data);
        } catch (e) {
          console.warn(`Failed to parse ${key}:`, e);
        }
      }
    }
    return [];
  }

  updateMetrics(todos) {
    const completed = todos.filter(t => t.completed || t.done).length;
    const total = todos.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    const overdue = todos.filter(t => {
      return !(t.completed || t.done) && t.dueDate && new Date(t.dueDate) < new Date();
    }).length;
    const overdueRate = total > 0 ? Math.round((overdue / total) * 100) : 0;
    
    const dailyAverage = Math.round((total / this.currentPeriod) * 10) / 10;
    const streak = this.calculateStreak(todos);

    // Update UI elements
    this.updateElement('completion-rate', `${completionRate}%`);
    this.updateElement('daily-average', dailyAverage);
    this.updateElement('current-streak', `${streak} days`);
    this.updateElement('overdue-rate', `${overdueRate}%`);

    // Add trend indicators
    this.updateElement('completion-trend', `${completed}/${total} completed`);
    this.updateElement('daily-trend', `${total} total tasks`);
    this.updateElement('streak-info', streak > 0 ? 'Keep it up!' : 'Start your streak!');
    this.updateElement('overdue-trend', `${overdue} overdue tasks`);
  }

  updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  updateCharts(todos) {
    if (!this.charts.completion) return;

    // Update completion trend
    const dailyData = this.getDailyCompletionData(todos);
    this.charts.completion.data.labels = dailyData.labels;
    this.charts.completion.data.datasets[0].data = dailyData.completed;
    this.charts.completion.data.datasets[1].data = dailyData.created;
    this.charts.completion.update();

    // Update priority breakdown
    if (this.charts.priority) {
      const priorityData = this.getPriorityData(todos);
      this.charts.priority.data.datasets[0].data = priorityData;
      this.charts.priority.update();
    }

    // Update category distribution
    if (this.charts.category) {
      const categoryData = this.getCategoryData(todos);
      this.charts.category.data.labels = categoryData.labels;
      this.charts.category.data.datasets[0].data = categoryData.data;
      this.charts.category.update();
    }

    // Update activity heatmap
    this.updateActivityHeatmap(todos);
  }

  getDailyCompletionData(todos) {
    const data = { labels: [], completed: [], created: [] };
    const endDate = new Date();
    
    for (let i = this.currentPeriod - 1; i >= 0; i--) {
      const date = new Date(endDate.getTime() - (i * 24 * 60 * 60 * 1000));
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      const dayCompleted = todos.filter(t => {
        const completedDate = t.completedAt || t.completed;
        return (t.completed || t.done) && completedDate && 
               new Date(completedDate).toDateString() === date.toDateString();
      }).length;
      
      const dayCreated = todos.filter(t => {
        const createdDate = t.created || t.dateCreated || Date.now();
        return new Date(createdDate).toDateString() === date.toDateString();
      }).length;
      
      data.labels.push(dateStr);
      data.completed.push(dayCompleted);
      data.created.push(dayCreated);
    }
    
    return data;
  }

  getPriorityData(todos) {
    const high = todos.filter(t => (t.priority || '').toLowerCase() === 'high').length;
    const medium = todos.filter(t => (t.priority || '').toLowerCase() === 'medium').length;
    const low = todos.filter(t => (t.priority || '').toLowerCase() === 'low').length;
    const none = todos.filter(t => !t.priority || t.priority === '').length;
    
    return [high, medium, low, none];
  }

  getCategoryData(todos) {
    const categories = {};
    todos.forEach(todo => {
      const category = todo.category || 'General';
      categories[category] = (categories[category] || 0) + 1;
    });
    
    return {
      labels: Object.keys(categories),
      data: Object.values(categories)
    };
  }

  updateActivityHeatmap(todos) {
    const heatmapContainer = document.getElementById('activity-heatmap');
    if (!heatmapContainer) return;

    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const hours = Array.from({length: 24}, (_, i) => i);
    
    // Create activity map
    const activityMap = {};
    todos.forEach(todo => {
      const completedDate = todo.completedAt || todo.completed;
      if ((todo.completed || todo.done) && completedDate) {
        const date = new Date(completedDate);
        const day = date.getDay();
        const hour = date.getHours();
        const key = `${day}-${hour}`;
        activityMap[key] = (activityMap[key] || 0) + 1;
      }
    });
    
    // Generate heatmap HTML
    const maxActivity = Math.max(...Object.values(activityMap), 1);
    
    heatmapContainer.innerHTML = `
      <div class="text-sm text-gray-400 mb-4">Task completion activity by time of day</div>
      <div class="grid grid-cols-24 gap-1 text-xs">
        ${hours.map(hour => `
          <div class="text-center text-gray-500 mb-1 text-xs">${hour}</div>
        `).join('')}
        ${weekdays.map((day, dayIndex) => `
          <div class="text-gray-400 text-right pr-2 col-span-24 font-medium">${day}</div>
          ${hours.map(hour => {
            const activity = activityMap[`${dayIndex + 1}-${hour}`] || 0;
            const intensity = activity / maxActivity;
            const opacity = Math.max(0.1, intensity);
            return `
              <div class="w-4 h-4 bg-blue-500 rounded-sm cursor-pointer hover:scale-110 transition-transform" 
                   style="opacity: ${opacity}" 
                   title="${activity} tasks completed on ${day} at ${hour}:00"></div>
            `;
          }).join('')}
        `).join('')}
      </div>
    `;
  }

  calculateStreak(todos) {
    const completedTodos = todos.filter(t => {
      const completedDate = t.completedAt || t.completed;
      return (t.completed || t.done) && completedDate;
    }).sort((a, b) => {
      const dateA = new Date(a.completedAt || a.completed);
      const dateB = new Date(b.completedAt || b.completed);
      return dateB - dateA;
    });
    
    if (completedTodos.length === 0) return 0;
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (let todo of completedTodos) {
      const completedDate = new Date(todo.completedAt || todo.completed);
      completedDate.setHours(0, 0, 0, 0);
      
      const diffDays = Math.floor((currentDate - completedDate) / (1000 * 60 * 60 * 24));
      
      if (diffDays === streak) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else if (diffDays > streak) {
        break;
      }
    }
    
    return streak;
  }

  generateInsights(todos) {
    const insights = [];
    const completed = todos.filter(t => t.completed || t.done);
    const total = todos.length;
    
    if (total === 0) {
      insights.push({
        icon: 'fas fa-info-circle',
        color: 'text-blue-400',
        title: 'No data yet',
        description: 'Start adding and completing tasks to see insights'
      });
    } else {
      const completionRate = (completed.length / total) * 100;
      
      if (completionRate >= 80) {
        insights.push({
          icon: 'fas fa-trophy',
          color: 'text-yellow-400',
          title: 'Excellent performance!',
          description: `You're crushing it with a ${Math.round(completionRate)}% completion rate.`
        });
      } else if (completionRate >= 60) {
        insights.push({
          icon: 'fas fa-thumbs-up',
          color: 'text-green-400',
          title: 'Good progress',
          description: `${Math.round(completionRate)}% completion rate. Keep up the momentum!`
        });
      } else {
        insights.push({
          icon: 'fas fa-chart-line',
          color: 'text-orange-400',
          title: 'Room for improvement',
          description: `${Math.round(completionRate)}% completion rate. Consider breaking down larger tasks.`
        });
      }
      
      // Most productive day insight
      const dayActivity = this.getMostProductiveDay(completed);
      if (dayActivity.day) {
        insights.push({
          icon: 'fas fa-calendar-day',
          color: 'text-purple-400',
          title: 'Most productive day',
          description: `You complete most tasks on ${dayActivity.day}s (${dayActivity.count} tasks).`
        });
      }
      
      // Priority insight
      const highPriority = todos.filter(t => (t.priority || '').toLowerCase() === 'high');
      if (highPriority.length > 0) {
        const highCompleted = highPriority.filter(t => t.completed || t.done).length;
        const highRate = (highCompleted / highPriority.length) * 100;
        insights.push({
          icon: 'fas fa-exclamation-circle',
          color: 'text-red-400',
          title: 'High priority focus',
          description: `${Math.round(highRate)}% of your high-priority tasks are completed.`
        });
      }
    }
    
    const container = document.getElementById('insights-container');
    if (container) {
      container.innerHTML = insights.map(insight => `
        <div class="flex items-start gap-3 p-3 bg-gray-700 rounded-lg">
          <i class="${insight.icon} ${insight.color} mt-1"></i>
          <div>
            <p class="text-white font-medium">${insight.title}</p>
            <p class="text-gray-400 text-sm">${insight.description}</p>
          </div>
        </div>
      `).join('');
    }
  }

  getMostProductiveDay(completed) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayCount = {};
    
    completed.forEach(todo => {
      const completedDate = todo.completedAt || todo.completed;
      if (completedDate) {
        const day = new Date(completedDate).getDay();
        const dayName = days[day];
        dayCount[dayName] = (dayCount[dayName] || 0) + 1;
      }
    });
    
    const mostProductive = Object.entries(dayCount)
      .sort(([,a], [,b]) => b - a)[0];
    
    return mostProductive ? { day: mostProductive[0], count: mostProductive[1] } : { day: null, count: 0 };
  }

  exportAnalytics() {
    const todos = this.getTasks();
    const report = {
      generatedAt: new Date().toISOString(),
      period: this.currentPeriod + ' days',
      totalTasks: todos.length,
      completedTasks: todos.filter(t => t.completed || t.done).length,
      overdueTasks: todos.filter(t => !(t.completed || t.done) && t.dueDate && new Date(t.dueDate) < new Date()).length,
      priorityBreakdown: this.getPriorityData(todos),
      categoryBreakdown: this.getCategoryData(todos),
      completionStreak: this.calculateStreak(todos)
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `productivity-analytics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    if (window.utils && window.utils.showToast) {
      window.utils.showToast('Analytics report exported successfully!', 'success');
    }
  }
}

// Initialize analytics page when navigation loads it
if (!window.analytics) {
  window.analytics = new AnalyticsPage();
}

// Auto-initialize if we're on the analytics section (only once)
if (!window.analyticsInitialized) {
  window.analyticsInitialized = true;
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (window.navigation && window.navigation.getCurrentSection() === 'analytics') {
        window.analytics.init();
      }
    });
  } else {
    if (window.navigation && window.navigation.getCurrentSection() === 'analytics') {
      window.analytics.init();
    }
  }
}
