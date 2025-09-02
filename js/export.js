/**
 * Export Module
 * Handles data export functionality
 */

class ExportManager {
  constructor() {
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.bindEvents();
    this.isInitialized = true;
  }

  bindEvents() {
    const exportBtn = document.getElementById('quick-export');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.showExportOptions());
    }
  }

  showExportOptions() {
    if (!window.modal) return;

    const content = `
      <div class="text-center">
        <h3 class="text-lg font-semibold mb-4">Export Tasks</h3>
        <div class="space-y-3">
          <button class="export-json w-full bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg">
            Export as JSON
          </button>
          <button class="export-csv w-full bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg">
            Export as CSV
          </button>
          <button class="export-txt w-full bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg">
            Export as Text
          </button>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('.export-json').addEventListener('click', () => {
      window.modal.closeModal();
      this.exportAsJSON();
    });

    modal.querySelector('.export-csv').addEventListener('click', () => {
      window.modal.closeModal();
      this.exportAsCSV();
    });

    modal.querySelector('.export-txt').addEventListener('click', () => {
      window.modal.closeModal();
      this.exportAsText();
    });
  }

  exportAsJSON() {
    if (!window.taskManager) return;

    const data = {
      tasks: window.taskManager.tasks,
      exportDate: new Date().toISOString(),
      version: '1.0'
    };

    this.downloadFile(JSON.stringify(data, null, 2), 'tasks.json', 'application/json');
  }

  exportAsCSV() {
    if (!window.taskManager) return;

    const tasks = window.taskManager.tasks;
    const headers = ['ID', 'Text', 'Completed', 'Priority', 'Category', 'Due Date', 'Created'];
    const rows = tasks.map(task => [
      task.id,
      `"${task.text}"`,
      task.completed ? 'Yes' : 'No',
      task.priority || 'Medium',
      task.category || 'General',
      task.dueDate || '',
      task.created
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    this.downloadFile(csvContent, 'tasks.csv', 'text/csv');
  }

  exportAsText() {
    if (!window.taskManager) return;

    const tasks = window.taskManager.tasks;
    let content = 'TODO LIST EXPORT\n';
    content += '=' .repeat(50) + '\n\n';

    tasks.forEach((task, index) => {
      content += `${index + 1}. ${task.text}\n`;
      content += `   Status: ${task.completed ? 'Completed' : 'Pending'}\n`;
      content += `   Priority: ${task.priority || 'Medium'}\n`;
      content += `   Category: ${task.category || 'General'}\n`;
      if (task.dueDate) {
        content += `   Due: ${new Date(task.dueDate).toLocaleDateString()}\n`;
      }
      content += `   Created: ${new Date(task.created).toLocaleDateString()}\n\n`;
    });

    this.downloadFile(content, 'tasks.txt', 'text/plain');
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (window.utils && window.utils.showToast) {
      window.utils.showToast(`Exported to ${filename}`, 'success');
    }
  }
}

// Initialize export manager
window.exportManager = new ExportManager();
