/**
 * Modal Module
 * Handles modal dialogs and overlays
 */

class ModalManager {
  constructor() {
    this.activeModal = null;
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    this.bindEvents();
    this.isInitialized = true;
  }

  bindEvents() {
    // Close modal on escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal) {
        this.closeModal();
      }
    });

    // Close modal on overlay click
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-overlay')) {
        this.closeModal();
      }
    });
  }

  showModal(content, options = {}) {
    this.closeModal(); // Close any existing modal

    const modal = document.createElement('div');
    modal.className = 'modal-overlay fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4';
    modal.innerHTML = `
      <div class="bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl mx-auto max-h-[90vh] overflow-y-auto">
        <div class="p-6">
          ${content}
        </div>
      </div>
    `;

    // Add entrance animation
    modal.style.opacity = '0';
    document.body.appendChild(modal);
    
    // Trigger animation
    requestAnimationFrame(() => {
      modal.style.transition = 'opacity 0.3s ease';
      modal.style.opacity = '1';
    });

    this.activeModal = modal;

    // Focus management
    const focusableElements = modal.querySelectorAll('button, input, select, textarea');
    if (focusableElements.length > 0) {
      setTimeout(() => focusableElements[0].focus(), 100);
    }

    return modal;
  }

  closeModal() {
    if (this.activeModal) {
      // Add exit animation
      this.activeModal.style.transition = 'opacity 0.3s ease';
      this.activeModal.style.opacity = '0';
      
      setTimeout(() => {
        if (this.activeModal) {
          this.activeModal.remove();
          this.activeModal = null;
        }
      }, 300);
    }
  }

  showConfirm(message, onConfirm, onCancel = null) {
    const content = `
      <div class="text-center">
        <p class="mb-6">${message}</p>
        <div class="flex space-x-4 justify-center">
          <button class="confirm-btn bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg">Confirm</button>
          <button class="cancel-btn bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg">Cancel</button>
        </div>
      </div>
    `;

    const modal = this.showModal(content);

    modal.querySelector('.confirm-btn').addEventListener('click', () => {
      this.closeModal();
      if (onConfirm) onConfirm();
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      this.closeModal();
      if (onCancel) onCancel();
    });
  }

  showConfirm(message, onConfirm, onCancel = null) {
    const content = `
      <div class="max-w-md mx-auto p-6">
        <div class="text-center mb-6">
          <div class="w-16 h-16 mx-auto mb-4 bg-red-500/20 rounded-full flex items-center justify-center">
            <i class="fas fa-exclamation-triangle text-red-500 text-2xl"></i>
          </div>
          <h3 class="text-lg font-semibold text-white mb-2">Confirm Action</h3>
          <p class="text-gray-300">${message}</p>
        </div>
        
        <div class="flex space-x-3">
          <button type="button" class="confirm-btn flex-1 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-medium transition-colors">
            <i class="fas fa-trash mr-2"></i>
            Delete
          </button>
          <button type="button" class="cancel-btn flex-1 bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg font-medium transition-colors">
            <i class="fas fa-times mr-2"></i>
            Cancel
          </button>
        </div>
      </div>
    `;

    const modal = this.showModal(content);

    modal.querySelector('.confirm-btn').addEventListener('click', () => {
      this.closeModal();
      if (onConfirm) onConfirm();
    });

    modal.querySelector('.cancel-btn').addEventListener('click', () => {
      this.closeModal();
      if (onCancel) onCancel();
    });

    return modal;
  }
}

// Initialize modal manager
window.modal = new ModalManager();
