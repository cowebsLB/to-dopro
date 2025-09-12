/**
 * Categories Page Module
 * Provides category management functionality
 */

class CategoriesPage {
  constructor() {
    this.STORAGE_KEY = 'TodoProCategories';
    this.SUPABASE_TABLE = 'categories';
    this.defaultCategories = [
      { id: 'general', name: 'General', color: 'gray', icon: 'general' },
      { id: 'work', name: 'Work', color: 'blue', icon: 'work' },
      { id: 'personal', name: 'Personal', color: 'green', icon: 'personal' },
      { id: 'shopping', name: 'Shopping', color: 'purple', icon: 'shopping' },
      { id: 'health', name: 'Health', color: 'red', icon: 'health' }
    ];
    this.supabaseUser = null;
    this.supabaseSyncEnabled = false;
    this.categories = [];
  }

  init() {
    this.checkSupabaseAuth().then(() => {
      this.loadCategories();
      this.createCategoriesUI();
      this.bindEvents();
      this.renderCategories();
    });
  }

  async checkSupabaseAuth() {
    if (window.supabaseClient && window.supabaseClient.supabase) {
      const { data: { user } } = await window.supabaseClient.supabase.auth.getUser();
      this.supabaseUser = user;
      this.supabaseSyncEnabled = !!user;
    }
  }

  createCategoriesUI() {
    const categoriesSection = document.getElementById('categories');
    if (!categoriesSection) return;

    categoriesSection.innerHTML = `
      <div class="categories-container">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-xl font-semibold">Categories</h3>
          <button id="add-category" class="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg flex items-center space-x-2">
            <i class="fas fa-plus"></i>
            <span>Add Category</span>
          </button>
        </div>
        
        <div id="categories-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <!-- Categories will be rendered here -->
        </div>
        
        <div class="mt-8">
          <h4 class="text-lg font-medium mb-4">Category Statistics</h4>
          <div id="category-stats" class="bg-gray-800 rounded-lg p-6">
            <!-- Statistics will be rendered here -->
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const addBtn = document.getElementById('add-category');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.showAddCategoryModal());
    }
  }

  renderCategories() {
    const grid = document.getElementById('categories-grid');
    if (!grid) return;

    grid.innerHTML = this.categories.map(category => `
      <div class="category-card bg-gray-800 rounded-lg p-4 hover:bg-gray-700 transition-colors">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center space-x-3">
            <span class="text-2xl">${window.icons?.toHTML?.(category.icon, { class: 'w-6 h-6' }) || ''}</span>
            <div>
              <h5 class="font-medium">${category.name}</h5>
              <p class="text-sm text-gray-400">${this.getTaskCount(category.id)} tasks</p>
            </div>
          </div>
          <div class="flex space-x-2">
            <button class="edit-category p-2 rounded-lg hover:bg-gray-600" data-id="${category.id}">
              <i class="fas fa-edit text-sm"></i>
            </button>
            <button class="delete-category p-2 rounded-lg hover:bg-red-600" data-id="${category.id}">
              <i class="fas fa-trash text-sm"></i>
            </button>
          </div>
        </div>
        <div class="w-full bg-gray-700 rounded-full h-2">
          <div class="bg-${category.color}-500 h-2 rounded-full" style="width: ${this.getCompletionPercentage(category.id)}%"></div>
        </div>
      </div>
    `).join('');

    // Bind events
    grid.querySelectorAll('.edit-category').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        this.editCategory(id);
      });
    });

    grid.querySelectorAll('.delete-category').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        this.deleteCategory(id);
      });
    });

    this.renderStats();
  }

  getTaskCount(categoryId) {
    if (!window.taskManager) return 0;
    return window.taskManager.tasks.filter(task => task.category === categoryId).length;
  }

  getCompletionPercentage(categoryId) {
    if (!window.taskManager) return 0;
    const categoryTasks = window.taskManager.tasks.filter(task => task.category === categoryId);
    if (categoryTasks.length === 0) return 0;
    const completed = categoryTasks.filter(task => task.completed).length;
    return Math.round((completed / categoryTasks.length) * 100);
  }

  renderStats() {
    const statsContainer = document.getElementById('category-stats');
    if (!statsContainer) return;

    const stats = this.categories.map(category => ({
      ...category,
      taskCount: this.getTaskCount(category.id),
      completedCount: window.taskManager ? 
        window.taskManager.tasks.filter(task => task.category === category.id && task.completed).length : 0
    }));

    statsContainer.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${stats.map(stat => `
          <div class="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
            <div class="flex items-center space-x-3">
              <span>${window.icons?.toHTML?.(stat.icon, { class: 'w-5 h-5' }) || ''}</span>
              <span>${stat.name}</span>
            </div>
            <div class="text-right">
              <div class="font-medium">${stat.completedCount}/${stat.taskCount}</div>
              <div class="text-sm text-gray-400">${stat.taskCount > 0 ? Math.round((stat.completedCount / stat.taskCount) * 100) : 0}% complete</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  showAddCategoryModal() {
    if (!window.modal) return;

    const content = `
      <div>
        <h3 class="text-lg font-semibold mb-4">Add New Category</h3>
        <form id="category-form" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Name</label>
            <input type="text" id="category-name" class="w-full px-3 py-2 bg-gray-700 rounded-lg" required>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Icon</label>
            <select id="category-icon" class="w-full px-3 py-2 bg-gray-700 rounded-lg" required>
              ${Object.keys(window.icons?.paths || {general:1,work:1,personal:1,shopping:1,health:1,finance:1}).map(k=>`<option value="${k}">${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Color</label>
            <select id="category-color" class="w-full px-3 py-2 bg-gray-700 rounded-lg" required>
              <option value="gray">Gray</option>
              <option value="blue">Blue</option>
              <option value="green">Green</option>
              <option value="red">Red</option>
              <option value="purple">Purple</option>
              <option value="yellow">Yellow</option>
            </select>
          </div>
          <div class="flex space-x-3">
            <button type="submit" class="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg">Add Category</button>
            <button type="button" class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg">Cancel</button>
          </div>
        </form>
      </div>
    `;

    const modal = window.modal.showModal(content);

    const form = modal.querySelector('#category-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.addCategory();
      window.modal.closeModal();
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      window.modal.closeModal();
    });
  }

  addCategory() {
    const name = document.getElementById('category-name').value;
    const icon = document.getElementById('category-icon').value;
    const color = document.getElementById('category-color').value;

    if (name && icon && color) {
      const id = name.toLowerCase().replace(/\s+/g, '-');
      if (this.categories.some(c => c.id === id)) {
        if (window.utils?.showToast) window.utils.showToast('Category already exists.', 'warning');
        return;
      }

      const newCategory = { id, name, icon, color, user_id: this.supabaseUser?.id || null };
      this.categories.push(newCategory);
      this.saveCategories();
      this.renderCategories();

      if (window.utils && window.utils.showToast) {
        window.utils.showToast('Category added successfully!', 'success');
      }
    }
  }

  editCategory(id) {
    if (!window.modal) return;
    const category = this.categories.find(c => c.id === id);
    if (!category) return;

    const content = `
      <div>
        <h3 class="text-lg font-semibold mb-4">Edit Category</h3>
        <form id="category-edit-form" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Name</label>
            <input type="text" id="edit-category-name" class="w-full px-3 py-2 bg-gray-700 rounded-lg" value="${category.name}" required>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Icon</label>
            <select id="edit-category-icon" class="w-full px-3 py-2 bg-gray-700 rounded-lg" required>
              ${Object.keys(window.icons?.paths || {general:1,work:1,personal:1,shopping:1,health:1,finance:1}).map(k=>`<option value="${k}" ${k===category.icon?'selected':''}>${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Color</label>
            <select id="edit-category-color" class="w-full px-3 py-2 bg-gray-700 rounded-lg" required>
              ${['gray','blue','green','red','purple','yellow'].map(c => `<option value="${c}" ${c===category.color?'selected':''}>${c[0].toUpperCase()+c.slice(1)}</option>`).join('')}
            </select>
          </div>
          <div class="flex space-x-3">
            <button type="submit" class="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg">Save</button>
            <button type="button" class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg">Cancel</button>
          </div>
        </form>
      </div>
    `;

    const modal = window.modal.showModal(content);

    const form = modal.querySelector('#category-edit-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const newName = document.getElementById('edit-category-name').value;
      const newIcon = document.getElementById('edit-category-icon').value;
      const newColor = document.getElementById('edit-category-color').value;

      // If name changes, update id too (and ensure uniqueness)
      const newId = newName.toLowerCase().replace(/\s+/g, '-');
      if (newId !== id && this.categories.some(c => c.id === newId)) {
        if (window.utils?.showToast) window.utils.showToast('Another category with this name exists.', 'error');
        return;
      }

      category.name = newName;
      category.icon = newIcon;
      category.color = newColor;

      if (newId !== id) {
        // Update references in tasks if taskManager exists
        if (window.taskManager?.tasks?.length) {
          window.taskManager.tasks.forEach(t => { if (t.category === id) t.category = newId; });
          if (window.storage?.saveTodos) window.storage.saveTodos(window.taskManager.tasks);
        }
        category.id = newId;
      }

  this.saveCategories();
  this.renderCategories();
  window.modal.closeModal();
  if (window.utils?.showToast) window.utils.showToast('Category updated!', 'success');
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => window.modal.closeModal());
  }

  deleteCategory(id) {
    if (window.modal) {
      window.modal.showConfirm(
        'Are you sure you want to delete this category?',
        () => {
          this.categories = this.categories.filter(cat => cat.id !== id);
          this.saveCategories();
          this.renderCategories();
          if (window.utils && window.utils.showToast) {
            window.utils.showToast('Category deleted!', 'success');
          }
        }
      );
    }
  }

  loadCategories() {
    if (this.supabaseSyncEnabled) {
      this.loadCategoriesFromSupabase();
    } else {
      try {
        const raw = localStorage.getItem(this.STORAGE_KEY);
        if (!raw) {
          this.categories = [...this.defaultCategories];
          return;
        }
        const data = JSON.parse(raw);
        this.categories = Array.isArray(data) ? data : [...this.defaultCategories];
      } catch (e) {
        console.warn('Failed to load categories, using defaults', e);
        this.categories = [...this.defaultCategories];
      }
    }
  }

  async loadCategoriesFromSupabase() {
    try {
      const { data, error } = await window.supabaseClient.supabase
        .from(this.SUPABASE_TABLE)
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      this.categories = data || [];
      this.renderCategories();
    } catch (e) {
      console.error('Supabase load error:', e);
      window.utils?.showToast('Failed to load categories from cloud', 'error');
      this.categories = [...this.defaultCategories];
    }
  }

  saveCategories() {
    if (this.supabaseSyncEnabled) {
      this.saveCategoriesToSupabase();
    } else {
      try {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.categories));
      } catch (e) {
        console.error('Failed to save categories', e);
      }
    }
  }

  async saveCategoriesToSupabase() {
    try {
      // Upsert all categories
      const { error } = await window.supabaseClient.supabase
        .from(this.SUPABASE_TABLE)
        .upsert(this.categories, { onConflict: ['id'] });
      if (error) throw error;
      window.utils?.showToast('Categories synced to cloud!', 'success');
    } catch (e) {
      console.error('Supabase save error:', e);
      window.utils?.showToast('Failed to sync categories to cloud', 'error');
    }
  }
}

// Initialize categories page when navigation loads it
window.categoriesManager = new CategoriesPage();

// Auto-initialize if we're on the categories section
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.location.hash === '#categories') {
      window.categoriesManager.init();
    }
  });
} else {
  if (window.location.hash === '#categories') {
    window.categoriesManager.init();
  }
}
