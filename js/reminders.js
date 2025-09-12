/**
 * Reminders Module
 * Handles reminder creation, notification, and management
 */

class RemindersManager {
  constructor() {
    this.reminders = [];
    this.notifications = [];
    this.isInitialized = false;
    this.notificationPermission = false;
    this.checkInterval = null;
    this.supabaseUser = null;
    this.supabaseSyncEnabled = false;
    this.SUPABASE_TABLE = 'reminders';
  }

  init() {
    if (this.isInitialized) return;
    try { window.integrations?.init?.(); } catch {}
    this.checkSupabaseAuth().then(() => {
      this.loadReminders();
      this.bindEvents();
      this.requestNotificationPermission();
      this.startReminderCheck();
      this.updateDisplay();
      this.isInitialized = true;
    });
  }

  async checkSupabaseAuth() {
    if (window.supabaseClient && window.supabaseClient.supabase) {
      const { data: { user } } = await window.supabaseClient.supabase.auth.getUser();
      this.supabaseUser = user;
      this.supabaseSyncEnabled = !!user;
    }
  }

  bindEvents() {
    // Create reminder
    document.getElementById('create-reminder-btn')?.addEventListener('click', () => this.createReminder());

    // Notification toggles
    document.getElementById('toggle-browser-notifications')?.addEventListener('click', () => this.toggleBrowserNotifications());
    document.getElementById('toggle-sound-alerts')?.addEventListener('click', () => this.toggleSoundAlerts());
    document.getElementById('toggle-email-reminders')?.addEventListener('click', () => this.toggleEmailReminders());

    // Enter key for reminder input
    document.getElementById('reminder-title')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.createReminder();
      }
    });
  }

  async requestNotificationPermission() {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      this.notificationPermission = permission === 'granted';
      this.updateNotificationToggle();
    }
  }

  createReminder() {
    const title = document.getElementById('reminder-title')?.value.trim();
    const message = document.getElementById('reminder-message')?.value.trim();
    const date = document.getElementById('reminder-date')?.value;
    const time = document.getElementById('reminder-time')?.value;
    const type = document.getElementById('reminder-type')?.value;
    const priority = document.getElementById('reminder-priority')?.value;

    if (!title) {
      this.showError('Reminder title is required');
      return;
    }

    if (!date || !time) {
      this.showError('Date and time are required');
      return;
    }

    const reminderDateTime = new Date(`${date}T${time}`);
    if (reminderDateTime <= new Date()) {
      this.showError('Reminder time must be in the future');
      return;
    }

    const reminder = {
      id: this.generateId(),
      title,
      message,
      datetime: reminderDateTime.toISOString(),
      type,
      priority,
      active: true,
      created: new Date().toISOString(),
      triggered: false,
      snoozeCount: 0,
      user_id: this.supabaseUser?.id || null
    };

    this.reminders.push(reminder);
    this.saveReminders();
    this.updateDisplay();
    this.clearForm();
    this.showSuccess(`Reminder "${title}" created successfully!`);

    // Optional integrations on create
    try {
      const flags = window.TodoApp?.constants?.INTEGRATIONS || {};
      if (flags.WEBHOOK_ON_CREATE) {
        window.integrations?.notifyWebhook?.('reminder_created', reminder);
      }
      if (flags.EMAIL_ON_CREATE) {
        window.integrations?.sendEmailReminder?.(reminder);
      }
    } catch {}
  }

  deleteReminder(reminderId) {
    if (!window.modal) return;

    const reminder = this.reminders.find(r => r.id === reminderId);
    if (!reminder) return;

    window.modal.showConfirm(
      `Delete reminder "${reminder.title}"?`,
      () => {
        this.reminders = this.reminders.filter(r => r.id !== reminderId);
        if (this.supabaseSyncEnabled) {
          this.deleteReminderFromSupabase(reminderId);
        }
        this.saveReminders();
        this.updateDisplay();
        this.showSuccess('Reminder deleted successfully!');
      }
    );
  }

  editReminder(reminderId) {
    const reminder = this.reminders.find(r => r.id === reminderId);
    if (!reminder || !window.modal) return;

    const datetime = new Date(reminder.datetime);
    const date = datetime.toISOString().split('T')[0];
    const time = datetime.toTimeString().substr(0, 5);

    const content = `
      <div class="max-w-md mx-auto">
        <h3 class="text-lg font-semibold mb-4">Edit Reminder</h3>
        <div class="space-y-4">
          <input type="text" id="edit-reminder-title" value="${reminder.title}" 
                 class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">
          <textarea id="edit-reminder-message" rows="3" 
                    class="w-full p-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500">${reminder.message}</textarea>
          <div class="grid grid-cols-2 gap-3">
            <input type="date" id="edit-reminder-date" value="${date}" class="p-3 bg-gray-700 rounded-lg">
            <input type="time" id="edit-reminder-time" value="${time}" class="p-3 bg-gray-700 rounded-lg">
          </div>
          <select id="edit-reminder-type" class="w-full p-3 bg-gray-700 rounded-lg">
            <option value="once" ${reminder.type === 'once' ? 'selected' : ''}>One-time reminder</option>
            <option value="daily" ${reminder.type === 'daily' ? 'selected' : ''}>Daily</option>
            <option value="weekly" ${reminder.type === 'weekly' ? 'selected' : ''}>Weekly</option>
            <option value="monthly" ${reminder.type === 'monthly' ? 'selected' : ''}>Monthly</option>
          </select>
          <select id="edit-reminder-priority" class="w-full p-3 bg-gray-700 rounded-lg">
            <option value="low" ${reminder.priority === 'low' ? 'selected' : ''}>Low Priority</option>
            <option value="medium" ${reminder.priority === 'medium' ? 'selected' : ''}>Medium Priority</option>
            <option value="high" ${reminder.priority === 'high' ? 'selected' : ''}>High Priority</option>
          </select>
          <div class="flex space-x-3">
            <button id="save-reminder" class="flex-1 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg transition">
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

    modal.querySelector('#save-reminder').addEventListener('click', () => {
      const newTitle = modal.querySelector('#edit-reminder-title').value.trim();
      const newMessage = modal.querySelector('#edit-reminder-message').value.trim();
      const newDate = modal.querySelector('#edit-reminder-date').value;
      const newTime = modal.querySelector('#edit-reminder-time').value;
      const newType = modal.querySelector('#edit-reminder-type').value;
      const newPriority = modal.querySelector('#edit-reminder-priority').value;

      if (!newTitle || !newDate || !newTime) {
        this.showError('Title, date, and time are required');
        return;
      }

      const newDateTime = new Date(`${newDate}T${newTime}`);
      if (newDateTime <= new Date()) {
        this.showError('Reminder time must be in the future');
        return;
      }

      reminder.title = newTitle;
      reminder.message = newMessage;
      reminder.datetime = newDateTime.toISOString();
      reminder.type = newType;
      reminder.priority = newPriority;
      reminder.updated = new Date().toISOString();

      this.saveReminders();
      this.updateDisplay();
      window.modal.closeModal();
      this.showSuccess('Reminder updated successfully!');
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  snoozeReminder(reminderId, minutes = 10) {
    const reminder = this.reminders.find(r => r.id === reminderId);
    if (!reminder) return;

    const newDateTime = new Date(reminder.datetime);
    newDateTime.setMinutes(newDateTime.getMinutes() + minutes);
    
    reminder.datetime = newDateTime.toISOString();
    reminder.triggered = false;
    reminder.snoozeCount = (reminder.snoozeCount || 0) + 1;

    this.saveReminders();
    this.updateDisplay();
    this.showInfo(`Reminder snoozed for ${minutes} minutes`);
  }

  startReminderCheck() {
    // Check every 30 seconds for due reminders
    this.checkInterval = setInterval(() => {
      this.checkDueReminders();
    }, 30000);

    // Initial check
    this.checkDueReminders();
  }

  checkDueReminders() {
    const now = new Date();
    
    this.reminders.forEach(reminder => {
      if (!reminder.active || reminder.triggered) return;

      const reminderTime = new Date(reminder.datetime);
      if (reminderTime <= now) {
        this.triggerReminder(reminder);
      }
    });
  }

  triggerReminder(reminder) {
    reminder.triggered = true;
    this.saveReminders();

    // Show browser notification
    if (this.notificationPermission) {
      this.showNotification(reminder);
    }

    // Play sound if enabled
    if (this.getSetting('soundAlerts', true)) {
      this.playNotificationSound();
    }

    // Show in-app alert
    this.showReminderAlert(reminder);

    // Schedule next occurrence for recurring reminders
    if (reminder.type !== 'once') {
      this.scheduleNextOccurrence(reminder);
    }

    // Optional integrations on due
    try {
      const flags = window.TodoApp?.constants?.INTEGRATIONS || {};
      if (flags.WEBHOOK_ON_DUE) {
        window.integrations?.notifyWebhook?.('reminder_due', reminder);
      }
      if (flags.EMAIL_ON_DUE) {
        window.integrations?.sendEmailReminder?.(reminder);
      }
    } catch {}

    this.updateDisplay();
  }

  showNotification(reminder) {
    if (!this.notificationPermission) return;

    const notification = new Notification(reminder.title, {
      body: reminder.message || 'Reminder alert',
      icon: '/favicon.ico',
      tag: reminder.id,
      requireInteraction: reminder.priority === 'high'
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Auto-close after 10 seconds (unless high priority)
    if (reminder.priority !== 'high') {
      setTimeout(() => notification.close(), 10000);
    }
  }

  showReminderAlert(reminder) {
    if (!window.modal) return;

    const content = `
      <div class="max-w-md mx-auto text-center">
        <div class="w-16 h-16 mx-auto mb-4 bg-blue-500/20 rounded-full flex items-center justify-center">
          <i class="fas fa-bell text-blue-500 text-2xl"></i>
        </div>
        <h3 class="text-xl font-bold mb-2">${reminder.title}</h3>
        ${reminder.message ? `<p class="text-gray-300 mb-4">${reminder.message}</p>` : ''}
        <div class="text-sm text-gray-400 mb-6">
          ${new Date(reminder.datetime).toLocaleString()}
        </div>
        <div class="flex space-x-3">
          <button id="snooze-reminder" class="flex-1 bg-orange-600 hover:bg-orange-700 p-3 rounded-lg transition">
            <i class="fas fa-clock mr-2"></i>Snooze 10m
          </button>
          <button id="dismiss-reminder" class="flex-1 bg-gray-600 hover:bg-gray-700 p-3 rounded-lg transition">
            <i class="fas fa-check mr-2"></i>Dismiss
          </button>
        </div>
      </div>
    `;

    const modal = window.modal.showModal(content);

    modal.querySelector('#snooze-reminder').addEventListener('click', () => {
      this.snoozeReminder(reminder.id, 10);
      window.modal.closeModal();
    });

    modal.querySelector('#dismiss-reminder').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  scheduleNextOccurrence(reminder) {
    const currentTime = new Date(reminder.datetime);
    let nextTime = new Date(currentTime);

    switch (reminder.type) {
      case 'daily':
        nextTime.setDate(nextTime.getDate() + 1);
        break;
      case 'weekly':
        nextTime.setDate(nextTime.getDate() + 7);
        break;
      case 'monthly':
        nextTime.setMonth(nextTime.getMonth() + 1);
        break;
    }

    // Create new reminder for next occurrence
    const nextReminder = {
      ...reminder,
      id: this.generateId(),
      datetime: nextTime.toISOString(),
      triggered: false,
      snoozeCount: 0,
      created: new Date().toISOString()
    };

    this.reminders.push(nextReminder);
    this.saveReminders();
  }

  playNotificationSound() {
    // Create audio element and play notification sound
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmEaBS...');
    audio.volume = 0.3;
    audio.play().catch(() => {}); // Ignore errors if audio fails
  }

  updateDisplay() {
    const container = document.getElementById('reminders-list');
    if (!container) return;

    const activeReminders = this.reminders.filter(r => r.active);

    if (activeReminders.length === 0) {
      container.innerHTML = `
        <div class="text-center text-gray-400 py-8">
          No active reminders. Create your first reminder above!
        </div>
      `;
      return;
    }

    // Sort reminders by datetime
    activeReminders.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    container.innerHTML = activeReminders.map(reminder => {
      const datetime = new Date(reminder.datetime);
      const isOverdue = datetime < new Date();
      const priorityColor = this.getPriorityColor(reminder.priority);

      return `
        <div class="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors">
          <div class="flex items-center justify-between mb-2">
            <h4 class="font-semibold ${isOverdue ? 'text-red-400' : ''}">${reminder.title}</h4>
            <div class="flex space-x-1">
              <button class="p-2 text-gray-400 hover:text-blue-400 transition-colors" 
                      onclick="window.remindersManager.editReminder('${reminder.id}')" title="Edit">
                ${window.icons?.toHTML?.('edit', { class: 'w-4 h-4' }) || ''}
              </button>
              <button class="p-2 text-gray-400 hover:text-red-400 transition-colors" 
                      onclick="window.remindersManager.deleteReminder('${reminder.id}')" title="Delete">
                ${window.icons?.toHTML?.('trash', { class: 'w-4 h-4' }) || ''}
              </button>
            </div>
          </div>
          ${reminder.message ? `<p class="text-gray-300 text-sm mb-2">${reminder.message}</p>` : ''}
          <div class="flex items-center justify-between text-xs">
            <div class="space-x-2">
              <span class="bg-${priorityColor} px-2 py-1 rounded">${reminder.priority}</span>
              <span class="bg-gray-600 px-2 py-1 rounded">${reminder.type}</span>
              ${reminder.snoozeCount > 0 ? `<span class="bg-orange-600 px-2 py-1 rounded">Snoozed ${reminder.snoozeCount}x</span>` : ''}
            </div>
            <span class="${isOverdue ? 'text-red-400' : 'text-gray-400'}">
              ${datetime.toLocaleString()}
            </span>
          </div>
          <div class="flex flex-wrap gap-2 text-xs">
            <button class="px-2 py-1 bg-blue-700 hover:bg-blue-600 rounded flex items-center gap-1" title="Add to Google Calendar"
              onclick="window.remindersManager.addToGoogleCalendar('${reminder.id}')">
              ${window.icons?.toHTML?.('calendarPlus', { class: 'w-4 h-4' }) || ''}<span>GCal</span>
            </button>
            <button class="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded flex items-center gap-1" title="Download ICS"
              onclick="window.remindersManager.downloadICS('${reminder.id}')">
              ${window.icons?.toHTML?.('download', { class: 'w-4 h-4' }) || ''}<span>ICS</span>
            </button>
            <button class="px-2 py-1 bg-green-700 hover:bg-green-600 rounded flex items-center gap-1" title="Send Email"
              onclick="window.remindersManager.emailReminder('${reminder.id}')">
              ${window.icons?.toHTML?.('email', { class: 'w-4 h-4' }) || ''}<span>Email</span>
            </button>
            <button class="px-2 py-1 bg-purple-700 hover:bg-purple-600 rounded flex items-center gap-1" title="Notify Webhook"
              onclick="window.remindersManager.postWebhook('${reminder.id}', 'due')">
              ${window.icons?.toHTML?.('share', { class: 'w-4 h-4' }) || ''}<span>Webhook</span>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  addToGoogleCalendar(id) {
    const rem = this.reminders.find(r => r.id === id); if (!rem) return;
    const url = window.integrations?.buildGoogleCalendarUrl?.(rem);
    if (url) window.open(url, '_blank'); else this.showInfo('Calendar integration not available');
  }

  downloadICS(id) {
    const rem = this.reminders.find(r => r.id === id); if (!rem) return;
    const ics = window.integrations?.generateICS?.(rem);
    if (ics) window.integrations.downloadTextFile(`${rem.title || 'reminder'}.ics`, ics, 'text/calendar');
  }

  async emailReminder(id) {
    const rem = this.reminders.find(r => r.id === id); if (!rem) return;
    await window.integrations?.sendEmailReminder?.(rem);
  }

  async postWebhook(id, event='due') {
    const rem = this.reminders.find(r => r.id === id); if (!rem) return;
    await window.integrations?.notifyWebhook?.(event, rem);
  }

  getPriorityColor(priority) {
    const colors = {
      high: 'red-600',
      medium: 'yellow-600',
      low: 'green-600'
    };
    return colors[priority] || 'gray-600';
  }

  clearForm() {
    document.getElementById('reminder-title').value = '';
    document.getElementById('reminder-message').value = '';
    document.getElementById('reminder-date').value = '';
    document.getElementById('reminder-time').value = '';
    document.getElementById('reminder-type').value = 'once';
    document.getElementById('reminder-priority').value = 'medium';
  }

  toggleBrowserNotifications() {
    if (!this.notificationPermission) {
      this.requestNotificationPermission();
    } else {
      this.showInfo('Browser notifications are enabled');
    }
  }

  toggleSoundAlerts() {
    const current = this.getSetting('soundAlerts', true);
    this.setSetting('soundAlerts', !current);
    this.showInfo(`Sound alerts ${!current ? 'enabled' : 'disabled'}`);
  }

  toggleEmailReminders() {
    try {
      const settings = JSON.parse(localStorage.getItem('reminder-settings') || '{}');
      const current = settings.emailAddress || '';
      const email = prompt('Enter your email address for reminders:', current);
      if (email !== null) {
        settings.emailAddress = email.trim();
        localStorage.setItem('reminder-settings', JSON.stringify(settings));
        if (email.trim()) {
          this.showSuccess('Email saved. Use the Email action on a reminder to send.');
        } else {
          this.showInfo('Email cleared.');
        }
      }
    } catch (e) {
      console.warn('Failed to save email', e);
      this.showError('Could not save email settings');
    }
  }

  updateNotificationToggle() {
    const button = document.getElementById('toggle-browser-notifications');
    if (button) {
      button.textContent = this.notificationPermission ? 'Enabled' : 'Enable';
      button.className = this.notificationPermission 
        ? 'bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg transition'
        : 'bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg transition';
    }
  }

  getSetting(key, defaultValue) {
    try {
      const settings = JSON.parse(localStorage.getItem('reminder-settings') || '{}');
      return settings[key] !== undefined ? settings[key] : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  setSetting(key, value) {
    try {
      const settings = JSON.parse(localStorage.getItem('reminder-settings') || '{}');
      settings[key] = value;
      localStorage.setItem('reminder-settings', JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving setting:', error);
    }
  }

  loadReminders() {
    if (this.supabaseSyncEnabled) {
      this.loadRemindersFromSupabase();
    } else {
      try {
        const saved = localStorage.getItem('todo-reminders');
        if (saved) {
          this.reminders = JSON.parse(saved);
        }
      } catch (error) {
        console.error('Error loading reminders:', error);
        this.reminders = [];
      }
    }
  }

  async loadRemindersFromSupabase() {
    try {
      const { data, error } = await window.supabaseClient.supabase
        .from(this.SUPABASE_TABLE)
        .select('*')
        .order('datetime', { ascending: true });
      if (error) throw error;
      this.reminders = data || [];
      this.updateDisplay();
    } catch (e) {
      console.error('Supabase load error:', e);
      window.utils?.showToast('Failed to load reminders from cloud', 'error');
      this.reminders = [];
    }
  }

  saveReminders() {
    if (this.supabaseSyncEnabled) {
      this.saveRemindersToSupabase();
    } else {
      try {
        localStorage.setItem('todo-reminders', JSON.stringify(this.reminders));
      } catch (error) {
        console.error('Error saving reminders:', error);
      }
    }
  }

  async saveRemindersToSupabase() {
    try {
      // Upsert all reminders
      const { error } = await window.supabaseClient.supabase
        .from(this.SUPABASE_TABLE)
        .upsert(this.reminders, { onConflict: ['id'] });
      if (error) throw error;
      window.utils?.showToast('Reminders synced to cloud!', 'success');
    } catch (e) {
      console.error('Supabase save error:', e);
      window.utils?.showToast('Failed to sync reminders to cloud', 'error');
    }
  }

  async deleteReminderFromSupabase(id) {
    try {
      const { error } = await window.supabaseClient.supabase
        .from(this.SUPABASE_TABLE)
        .delete()
        .eq('id', id);
      if (error) throw error;
    } catch (e) {
      console.error('Supabase delete error:', e);
    }
  }

  generateId() {
    return 'rem_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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

  destroy() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }
}

// Initialize reminders manager
window.remindersManager = new RemindersManager();
