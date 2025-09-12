/**
 * Service Worker for TodoPro - Advanced Task Management
 * Provides offline caching, improved performance, and PWA features
 */

const CACHE_VERSION = 'v2.0.0';
const CACHE_NAME = `todopro-${CACHE_VERSION}`;
const STATIC_CACHE = `todopro-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `todopro-dynamic-${CACHE_VERSION}`;
const API_CACHE = `todopro-api-${CACHE_VERSION}`;

// Assets to cache immediately
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/custom-theme.css',
  './js/config.js',
  './js/storage.js',
  './js/utils.js',
  './js/icons.js',
  './js/theme.js',
  './js/modal.js',
  './js/integrations.js',
  './js/taskManager.js',
  './js/navigation.js',
  './js/dashboard.js',
  './js/dragdrop.js',
  './js/export.js',
  './js/filters.js',
  './js/tasks.js',
  './js/app-new.js',
  './js/analytics.js',
  './js/pages/analytics.js',
  './js/pages/calendar.js',
  './js/pages/categories.js',
  './js/archives.js',
  './js/goals.js',
  './js/history.js',
  './js/reminders.js',
  './js/subtasks.js'
];

// External assets to cache (CDNs)
const EXTERNAL_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  self.skipWaiting();

  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(STATIC_CACHE).then(cache => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      }),

      // Cache external assets
      caches.open(STATIC_CACHE).then(cache => {
        console.log('[SW] Caching external assets');
        return Promise.all(
          EXTERNAL_ASSETS.map(url =>
            fetch(url, { mode: 'no-cors' })
              .then(response => cache.put(url, response))
              .catch(() => console.log(`[SW] Failed to cache: ${url}`))
          )
        );
      })
    ])
  );
});

// Activate event - clean up old caches and claim clients
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');

  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE && cacheName !== API_CACHE) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),

      // Take control of all clients
      self.clients.claim()
    ])
  );
});

// Fetch event - serve from cache with network fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip chrome-extension and other non-http requests
  if (!request.url.startsWith('http')) return;

  // Handle different types of requests
  if (url.pathname.startsWith('/api/')) {
    // API requests - Network first with cache fallback
    event.respondWith(handleApiRequest(request));
  } else if (STATIC_ASSETS.some(asset => url.pathname.endsWith(asset)) ||
             EXTERNAL_ASSETS.some(asset => url.href === asset)) {
    // Static assets - Cache first
    event.respondWith(handleStaticRequest(request));
  } else {
    // Other requests - Network first with cache fallback
    event.respondWith(handleDynamicRequest(request));
  }
});

// Handle API requests (Network first)
async function handleApiRequest(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(API_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log('[SW] Network failed, trying cache for:', request.url);
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    throw error;
  }
}

// Handle static assets (Cache first)
async function handleStaticRequest(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log('[SW] Failed to fetch static asset:', request.url);
    throw error;
  }
}

// Handle dynamic requests (Network first with offline fallback)
async function handleDynamicRequest(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log('[SW] Network failed, trying cache for:', request.url);

    // Try cache first
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // Fallback for navigation requests
    if (request.mode === 'navigate') {
      const fallbackResponse = await caches.match('./index.html');
      if (fallbackResponse) {
        return fallbackResponse;
      }
    }

    // Return offline page for HTML requests
    if (request.headers.get('accept').includes('text/html')) {
      return new Response(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>TodoPro - Offline</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: Inter, sans-serif; text-align: center; padding: 50px; background: #1a1a1a; color: white; }
            .offline-message { max-width: 500px; margin: 0 auto; }
            .retry-btn { background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="offline-message">
            <h1>🔌 You're Offline</h1>
            <p>TodoPro is currently unavailable. Please check your internet connection and try again.</p>
            <button class="retry-btn" onclick="window.location.reload()">Retry</button>
          </div>
        </body>
        </html>
      `, {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    throw error;
  }
}

// Background sync for data synchronization
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);

  if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasksToCloud());
  }
});

// Push notifications for reminders
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received');

  if (!event.data) return;

  const data = event.data.json();
  const options = {
    body: data.body || 'You have a task reminder!',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    vibrate: [200, 100, 200],
    tag: data.tag || 'todo-reminder',
    requireInteraction: true,
    actions: [
      { action: 'view', title: 'View Tasks' },
      { action: 'snooze', title: 'Snooze 10min' }
    ],
    data: data
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'TodoPro Reminder', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.action);

  event.notification.close();

  if (event.action === 'view') {
    event.waitUntil(
      clients.openWindow('/')
    );
  } else if (event.action === 'snooze') {
    // Snooze logic would be implemented here
    console.log('[SW] Snoozing notification');
  } else {
    // Default action - open app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Periodic background sync (if supported)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'update-content') {
    event.waitUntil(updateContent());
  }
});

// Helper function for background sync
async function syncTasksToCloud() {
  console.log('[SW] Syncing tasks to cloud...');
  // Implementation for syncing localStorage data to cloud service
  // This would be implemented when adding cloud sync feature
}

// Helper function for periodic content updates
async function updateContent() {
  console.log('[SW] Updating content...');
  // Implementation for periodic content updates
  // Could refresh cached data, check for updates, etc.
}

// Error handling
self.addEventListener('error', (event) => {
  console.error('[SW] Service worker error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('[SW] Unhandled promise rejection:', event.reason);
});
