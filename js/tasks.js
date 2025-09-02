/**
 * Tasks Module
 * Additional task-related functionality
 */

class TasksModule {
  constructor() {
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.bindEvents();
    this.isInitialized = true;
  }

  bindEvents() {
    // Task item events are handled by TaskManager
    // This module can handle additional task-specific features
  }

  // Additional task utilities can be added here
  formatTaskForDisplay(task) {
    return {
      ...task,
      displayText: task.text,
      isOverdue: task.dueDate && !task.completed && new Date(task.dueDate) < new Date(),
      daysUntilDue: task.dueDate ? Math.ceil((new Date(task.dueDate) - new Date()) / (1000 * 60 * 60 * 24)) : null
    };
  }

  getTaskStats(tasks) {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length;

    return { total, completed, pending, overdue };
  }
}

// Initialize tasks module
window.tasksModule = new TasksModule();
