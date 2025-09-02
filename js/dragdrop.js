/**
 * Drag and Drop Module
 * Handles drag and drop functionality for tasks
 */

class DragDropManager {
  constructor() {
    this.draggedElement = null;
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.bindEvents();
    this.isInitialized = true;
  }

  bindEvents() {
    document.addEventListener('dragstart', (e) => {
      if (e.target.classList.contains('task-item')) {
        this.draggedElement = e.target;
        e.target.classList.add('opacity-50');
      }
    });

    document.addEventListener('dragend', (e) => {
      if (this.draggedElement) {
        this.draggedElement.classList.remove('opacity-50');
        this.draggedElement = null;
      }
    });

    document.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.target.classList.contains('task-item') && e.target !== this.draggedElement) {
        e.target.classList.add('border-t-2', 'border-blue-500');
      }
    });

    document.addEventListener('dragleave', (e) => {
      if (e.target.classList.contains('task-item')) {
        e.target.classList.remove('border-t-2', 'border-blue-500');
      }
    });

    document.addEventListener('drop', (e) => {
      e.preventDefault();
      if (e.target.classList.contains('task-item') && this.draggedElement) {
        e.target.classList.remove('border-t-2', 'border-blue-500');
        this.handleDrop(this.draggedElement, e.target);
      }
    });
  }

  handleDrop(draggedElement, targetElement) {
    const draggedId = draggedElement.dataset.taskId;
    const targetId = targetElement.dataset.taskId;

    if (draggedId && targetId && window.taskManager) {
      // Reorder tasks
      const tasks = window.taskManager.tasks;
      const draggedIndex = tasks.findIndex(t => t.id === draggedId);
      const targetIndex = tasks.findIndex(t => t.id === targetId);

      if (draggedIndex !== -1 && targetIndex !== -1) {
        const [draggedTask] = tasks.splice(draggedIndex, 1);
        tasks.splice(targetIndex, 0, draggedTask);
        window.taskManager.saveTasks();
        window.taskManager.render();
      }
    }
  }
}

// Initialize drag and drop
window.dragDrop = new DragDropManager();
