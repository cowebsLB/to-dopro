/**
 * History Manager
 * Tracks and displays productivity history and statistics
 */

class HistoryManager {
  constructor() {
    this.activityHistory = [];
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.loadHistory();
    this.bindEvents();
    this.updateDisplay();
    this.isInitialized = true;
  }

  bindEvents() {
    // Filter change
    document.getElementById('history-filter')?.addEventListener('change', (e) => {
      this.filterHistory(e.target.value);
    });

    // Export history
    document.getElementById('export-history')?.addEventListener('click', () => {
      this.exportHistory();
    });
  }

  logActivity(type, taskId, taskText, details = {}) {
    const activity = {
      id: this.generateId(),
      type,
      taskId,
      taskText,
      timestamp: new Date().toISOString(),
      details
    };

    this.activityHistory.unshift(activity); // Add to beginning for latest first
    
    // Keep only last 1000 activities to manage storage
    if (this.activityHistory.length > 1000) {
      this.activityHistory = this.activityHistory.slice(0, 1000);
    }

    this.saveHistory();
    
    // Update display if history section is active
    if (document.getElementById('history')?.classList.contains('active')) {
      this.updateDisplay();
    }
  }

  updateDisplay() {
    this.updateStatistics();
    this.updateRecentActivity();
    this.updateActivityChart();
  }

  updateStatistics() {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    // Today's stats
    const todayActivities = this.activityHistory.filter(activity => 
      new Date(activity.timestamp) >= todayStart
    );
    const todayCompleted = todayActivities.filter(activity => activity.type === 'completed').length;
    const todayCreated = todayActivities.filter(activity => activity.type === 'created').length;

    // Week's stats
    const weekActivities = this.activityHistory.filter(activity => 
      new Date(activity.timestamp) >= weekStart
    );
    const weekCompleted = weekActivities.filter(activity => activity.type === 'completed').length;
    const weekStreak = this.calculateStreak();

    // Month's stats
    const monthActivities = this.activityHistory.filter(activity => 
      new Date(activity.timestamp) >= monthStart
    );
    const monthCompleted = monthActivities.filter(activity => activity.type === 'completed').length;
    const monthAverage = Math.round(monthCompleted / today.getDate());

    // All time stats
    const totalCompleted = this.activityHistory.filter(activity => activity.type === 'completed').length;
    const bestDay = this.getBestDay();

    // Update UI
    document.getElementById('today-completed').textContent = todayCompleted;
    document.getElementById('today-created').textContent = todayCreated;
    document.getElementById('week-completed').textContent = weekCompleted;
    document.getElementById('week-streak').textContent = weekStreak;
    document.getElementById('month-completed').textContent = monthCompleted;
    document.getElementById('month-average').textContent = monthAverage;
    document.getElementById('total-completed').textContent = totalCompleted;
    document.getElementById('best-day').textContent = bestDay;
  }

  updateRecentActivity() {
    const container = document.getElementById('recent-activity-list');
    if (!container) return;

    if (this.activityHistory.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8">
          No activity recorded yet. Start using the app to see your history!
        </div>
      `;
      return;
    }

    // Show last 50 activities
    const recentActivities = this.activityHistory.slice(0, 50);

    container.innerHTML = recentActivities.map(activity => {
      const time = new Date(activity.timestamp);
      const timeAgo = this.getTimeAgo(time);
      const icon = this.getActivityIcon(activity.type);
      const color = this.getActivityColor(activity.type);

      return `
        <div class="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
          <div class="w-8 h-8 ${color} rounded-full flex items-center justify-center">
            <i class="fas ${icon} text-sm"></i>
          </div>
          <div class="flex-1">
            <div class="font-medium">${this.getActivityDescription(activity)}</div>
            <div class="text-sm text-gray-400">${timeAgo}</div>
          </div>
          <div class="text-xs text-gray-500">
            ${time.toLocaleTimeString()}
          </div>
        </div>
      `;
    }).join('');
  }

  updateActivityChart() {
    const canvas = document.getElementById('activity-chart');
    if (!canvas) return;

    // Ensure canvas resolution matches its displayed size (for crisp text)
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const displayWidth = Math.max(320, Math.floor(rect.width));
    const displayHeight = Math.max(200, Math.floor(rect.height));
    if (canvas.width !== Math.floor(displayWidth * dpr) || canvas.height !== Math.floor(displayHeight * dpr)) {
      canvas.width = Math.floor(displayWidth * dpr);
      canvas.height = Math.floor(displayHeight * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); // reset any transforms
    ctx.scale(dpr, dpr); // work in CSS pixels

    const chartData = this.getChartData(30);

    // Clear canvas (in CSS pixel space)
    ctx.clearRect(0, 0, displayWidth, displayHeight);

    // Draw simple bar chart
    this.drawSimpleChart(ctx, chartData, displayWidth, displayHeight);
  }

  getChartData(days) {
    const data = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dayActivities = this.activityHistory.filter(activity => {
        const activityDate = new Date(activity.timestamp);
        return activityDate >= date && activityDate < nextDate;
      });

      const completed = dayActivities.filter(activity => activity.type === 'completed').length;
      const created = dayActivities.filter(activity => activity.type === 'created').length;

      data.push({
        date: date,
        completed,
        created,
        label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : date.getDate().toString()
      });
    }

    return data;
  }

  drawSimpleChart(ctx, data, width, height) {
    const paddingLeft = 46;
    const paddingRight = 12;
    const paddingTop = 20;
    const paddingBottom = 36;
    const chartWidth = Math.max(10, width - (paddingLeft + paddingRight));
    const chartHeight = Math.max(10, height - (paddingTop + paddingBottom));
    const barWidth = chartWidth / data.length;
    const maxValue = Math.max(...data.map(d => Math.max(d.completed, d.created)), 1);

    // Set font and colors
    ctx.font = '12px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.fillStyle = '#374151';

    // Draw grid lines
    for (let i = 0; i <= 5; i++) {
      const y = paddingTop + (chartHeight / 5) * i;
      ctx.strokeStyle = '#4B5563';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(width - paddingRight, y);
      ctx.stroke();

      // Y-axis labels
      const value = Math.round((maxValue / 5) * (5 - i));
      ctx.fillStyle = '#9CA3AF';
      ctx.textAlign = 'right';
      ctx.fillText(value.toString(), paddingLeft - 8, y + 4);
    }

    // Draw bars
    ctx.textAlign = 'center';
    data.forEach((item, index) => {
      const x = paddingLeft + index * barWidth;
      const completedHeight = (item.completed / maxValue) * chartHeight;
      const createdHeight = (item.created / maxValue) * chartHeight;

      // Completed tasks (blue)
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(x + 2, paddingTop + chartHeight - completedHeight, barWidth / 2 - 2, completedHeight);

      // Created tasks (green)
      ctx.fillStyle = '#10B981';
      ctx.fillRect(x + barWidth / 2, paddingTop + chartHeight - createdHeight, barWidth / 2 - 2, createdHeight);

      // X-axis labels
      ctx.fillStyle = '#9CA3AF';
      // Auto-skip labels to avoid overlap
      const approxLabelWidth = 24; // px
      const maxLabels = Math.max(4, Math.floor(chartWidth / approxLabelWidth));
      const step = Math.max(1, Math.ceil(data.length / maxLabels));
      if (index % step === 0 || index === data.length - 1 || item.label === 'Today' || item.label === 'Yesterday') {
        ctx.fillText(item.label, x + barWidth / 2, height - paddingBottom + 16);
      }
    });

    // Legend
    const legendX = width - paddingRight - 120;
    const legendY = paddingTop + 4;
    const legendLineH = 18;
    // optional backdrop for contrast
    ctx.fillStyle = 'rgba(17,24,39,0.6)'; // bg-gray-900/60
    ctx.fillRect(legendX - 8, legendY - 6, 130, legendLineH * 2 + 12);

    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(legendX, legendY, 12, 12);
    ctx.fillStyle = '#E5E7EB';
    ctx.textAlign = 'left';
    ctx.fillText('Completed', legendX + 18, legendY + 10);

    ctx.fillStyle = '#10B981';
    ctx.fillRect(legendX, legendY + legendLineH, 12, 12);
    ctx.fillStyle = '#E5E7EB';
    ctx.fillText('Created', legendX + 18, legendY + legendLineH + 10);
  }

  calculateStreak() {
    const today = new Date();
    let streak = 0;
    let currentDate = new Date(today);

    while (true) {
      const dayStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const dayActivities = this.activityHistory.filter(activity => {
        const activityDate = new Date(activity.timestamp);
        return activityDate >= dayStart && activityDate < dayEnd &&
               activity.type === 'completed';
      });

      if (dayActivities.length > 0) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }

      // Prevent infinite loop
      if (streak > 365) break;
    }

    return streak;
  }

  getBestDay() {
    const dailyStats = {};

    this.activityHistory
      .filter(activity => activity.type === 'completed')
      .forEach(activity => {
        const date = new Date(activity.timestamp).toDateString();
        dailyStats[date] = (dailyStats[date] || 0) + 1;
      });

    const maxTasks = Math.max(...Object.values(dailyStats), 0);
    return maxTasks;
  }

  filterHistory(filterType) {
    const filteredActivities = filterType === 'all' 
      ? this.activityHistory 
      : this.activityHistory.filter(activity => activity.type === filterType);

    // Update the display with filtered activities
    this.displayFilteredActivities(filteredActivities);
  }

  displayFilteredActivities(activities) {
    const container = document.getElementById('recent-activity-list');
    if (!container) return;

    if (activities.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8">
          No activities found for this filter.
        </div>
      `;
      return;
    }

    container.innerHTML = activities.slice(0, 100).map(activity => {
      const time = new Date(activity.timestamp);
      const timeAgo = this.getTimeAgo(time);
      const icon = this.getActivityIcon(activity.type);
      const color = this.getActivityColor(activity.type);

      return `
        <div class="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
          <div class="w-8 h-8 ${color} rounded-full flex items-center justify-center">
            <i class="fas ${icon} text-sm"></i>
          </div>
          <div class="flex-1">
            <div class="font-medium">${this.getActivityDescription(activity)}</div>
            <div class="text-sm text-gray-400">${timeAgo}</div>
          </div>
          <div class="text-xs text-gray-500">
            ${time.toLocaleTimeString()}
          </div>
        </div>
      `;
    }).join('');
  }

  exportHistory() {
    if (this.activityHistory.length === 0) {
      this.showError('No history to export');
      return;
    }

    const data = {
      activityHistory: this.activityHistory,
      exported: new Date().toISOString(),
      version: '1.0'
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-history-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    this.showSuccess('Activity history exported successfully!');
  }

  getActivityIcon(type) {
    const icons = {
      created: 'fa-plus',
      completed: 'fa-check',
      edited: 'fa-edit',
      deleted: 'fa-trash',
      archived: 'fa-archive'
    };
    return icons[type] || 'fa-circle';
  }

  getActivityColor(type) {
    const colors = {
      created: 'bg-blue-600',
      completed: 'bg-green-600',
      edited: 'bg-yellow-600',
      deleted: 'bg-red-600',
      archived: 'bg-purple-600'
    };
    return colors[type] || 'bg-gray-600';
  }

  getActivityDescription(activity) {
    const descriptions = {
      created: `Created task: "${activity.taskText}"`,
      completed: `Completed task: "${activity.taskText}"`,
      edited: `Edited task: "${activity.taskText}"`,
      deleted: `Deleted task: "${activity.taskText}"`,
      archived: `Archived task: "${activity.taskText}"`
    };
    return descriptions[activity.type] || `${activity.type}: "${activity.taskText}"`;
  }

  getTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  }

  loadHistory() {
    try {
      const saved = localStorage.getItem('todo-activity-history');
      if (saved) {
        this.activityHistory = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Error loading activity history:', error);
      this.activityHistory = [];
    }
  }

  saveHistory() {
    try {
      localStorage.setItem('todo-activity-history', JSON.stringify(this.activityHistory));
    } catch (error) {
      console.error('Error saving activity history:', error);
    }
  }

  generateId() {
    return 'activity_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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

// Initialize history manager
window.historyManager = new HistoryManager();
