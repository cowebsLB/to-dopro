/**
 * Calendar Page Module
 * Provides calendar view for tasks
 */

class CalendarPage {
  constructor() {
    this.currentDate = new Date();
    this.selectedDate = null;
  }

  init() {
    this.createCalendarUI();
    this.bindEvents();
    this.renderCalendar();
  }

  createCalendarUI() {
    const calendarSection = document.getElementById('calendar');
    if (!calendarSection) return;

    calendarSection.innerHTML = `
      <div class="calendar-container">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-xl font-semibold">Calendar View</h3>
          <div class="flex items-center space-x-4">
            <button id="prev-month" class="p-2 rounded-lg hover:bg-gray-700">
              <i class="fas fa-chevron-left"></i>
            </button>
            <h4 id="calendar-title" class="text-lg font-medium"></h4>
            <button id="next-month" class="p-2 rounded-lg hover:bg-gray-700">
              <i class="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>
        
        <div class="grid grid-cols-7 gap-2 mb-4">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => 
            `<div class="p-2 text-center text-sm font-medium text-gray-400">${day}</div>`
          ).join('')}
        </div>
        
        <div id="calendar-grid" class="grid grid-cols-7 gap-2">
          <!-- Calendar days will be rendered here -->
        </div>
        
        <div id="calendar-tasks" class="mt-6">
          <h5 class="text-lg font-medium mb-4">Tasks for <span id="selected-date"></span></h5>
          <div id="date-tasks" class="space-y-2">
            <!-- Tasks for selected date -->
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const prevBtn = document.getElementById('prev-month');
    const nextBtn = document.getElementById('next-month');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.renderCalendar();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.renderCalendar();
      });
    }
  }

  renderCalendar() {
    const title = document.getElementById('calendar-title');
    const grid = document.getElementById('calendar-grid');

    if (!title || !grid) return;

    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    title.textContent = new Date(year, month).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long' 
    });

    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const prevLastDate = new Date(year, month, 0).getDate();

    let html = '';

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      html += `<div class="calendar-day p-2 text-center text-gray-500">${prevLastDate - i}</div>`;
    }

    // Current month days
    for (let date = 1; date <= lastDate; date++) {
      const currentDate = new Date(year, month, date);
      const isToday = this.isToday(currentDate);
      const hasTasks = this.hasTasksOnDate(currentDate);
      
      html += `
        <div class="calendar-day p-2 text-center cursor-pointer rounded-lg hover:bg-gray-700 ${isToday ? 'bg-blue-600' : ''} ${hasTasks ? 'font-bold' : ''}" 
             data-date="${currentDate.toISOString().split('T')[0]}">
          ${date}
          ${hasTasks ? '<div class="w-1 h-1 bg-blue-500 rounded-full mx-auto mt-1"></div>' : ''}
        </div>
      `;
    }

    // Next month days
    const remainingCells = 42 - (firstDay + lastDate);
    for (let i = 1; i <= remainingCells; i++) {
      html += `<div class="calendar-day p-2 text-center text-gray-500">${i}</div>`;
    }

    grid.innerHTML = html;

    // Bind day click events
    grid.querySelectorAll('.calendar-day[data-date]').forEach(day => {
      day.addEventListener('click', () => {
        const dateStr = day.dataset.date;
        this.selectedDate = new Date(dateStr);
        this.showTasksForDate(this.selectedDate);
      });
    });
  }

  isToday(date) {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  hasTasksOnDate(date) {
    if (!window.taskManager) return false;
    
    return window.taskManager.tasks.some(task => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return taskDate.toDateString() === date.toDateString();
    });
  }

  showTasksForDate(date) {
    const dateDisplay = document.getElementById('selected-date');
    const tasksContainer = document.getElementById('date-tasks');

    if (!dateDisplay || !tasksContainer) return;

    dateDisplay.textContent = date.toLocaleDateString();

    if (!window.taskManager) {
      tasksContainer.innerHTML = '<p class="text-gray-400">No tasks available</p>';
      return;
    }

    const tasksForDate = window.taskManager.tasks.filter(task => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return taskDate.toDateString() === date.toDateString();
    });

    if (tasksForDate.length === 0) {
      tasksContainer.innerHTML = '<p class="text-gray-400">No tasks for this date</p>';
      return;
    }

    tasksContainer.innerHTML = tasksForDate.map(task => `
      <div class="bg-gray-700 rounded-lg p-3 ${task.completed ? 'opacity-60' : ''}">
        <div class="flex items-center justify-between">
          <span class="${task.completed ? 'line-through text-gray-400' : ''}">${task.text}</span>
          <span class="text-xs px-2 py-1 rounded ${task.priority === 'high' ? 'bg-red-600' : task.priority === 'medium' ? 'bg-yellow-600' : 'bg-green-600'}">
            ${task.priority || 'low'}
          </span>
        </div>
      </div>
    `).join('');
  }
}

// Initialize calendar page when navigation loads it
window.calendarManager = new CalendarPage();

// Auto-initialize if we're on the calendar section
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.location.hash === '#calendar') {
      window.calendarManager.init();
    }
  });
} else {
  if (window.location.hash === '#calendar') {
    window.calendarManager.init();
  }
}
