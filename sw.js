// ============================================================
// sw.js — Service Worker для ChatD (PWA)
// Стратегия: cache-first для локальных и CDN, network-only для API
// ============================================================

const CACHE_NAME = 'chatd-v0.9.8';

// Локальные файлы, которые кэшируем при установке
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',

  // CSS — агрегаторы
  './css/1-variables.css',
  './css/2-base.css',
  './css/3-layout.css',
  './css/4-messages.css',
  './css/5-components.css',
  './css/6-responsive.css',

  // CSS — партиалы (для гарантированного офлайна)
  './css/3-layout/_sidebar.css',
  './css/3-layout/_header.css',
  './css/3-layout/_composer.css',
  './css/3-layout/_main.css',
  './css/3-layout/_misc.css',

  './css/4-messages/_msg-base.css',
  './css/4-messages/_msg-actions.css',
  './css/4-messages/_markdown.css',
  './css/4-messages/_attachments.css',

  './css/5-components/_aliases.css',
  './css/5-components/_chat-item.css',
  './css/5-components/_chat-section.css',
  './css/5-components/_header-chips.css',
  "./css/5-components/_composer-chips.css",
  './css/5-components/_menu.css',
  './css/5-components/_modal.css',
  './css/5-components/_overlay.css',
  './js/0-utils.js',
  './js/1-config.js',
  './js/2-state.js',
  './js/3-markdown.js',
  './js/4-db.js',
  './js/5-theme.js',
  './js/6-models.js',
  './js/7-chats-core.js',
  './js/8-sidebar.js',
  './js/9-messages.js',
  './js/10a-composer-context.js',
'./js/10b-composer-files.js',
'./js/10c-composer-ui.js',
'./js/10d-composer-send.js',
'./js/10e-composer-continue.js',
  './js/11-modals.js',
  './js/12-payments.js',
  './js/13-import-export.js',
  './js/13b-deepseek-import.js',
  './js/14-init.js',
  './js/15-mobile.js',
  './icons/icon-28.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

// ============================================================
// Установка: кэшируем локальные файлы
// ============================================================
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch((err) => console.warn('[SW] install cache error:', err))
  );
});

// ============================================================
// Активация: удаляем старые кэши
// ============================================================
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// ============================================================
// Fetch: стратегия
// - API (chat/completions, user/balance) → только сеть
// - Локальные и CDN → сначала кэш, потом сеть + кэширование
// ============================================================
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // 1) API-запросы не кэшируем — всегда в сеть
  if (
    url.pathname.includes('/chat/completions') ||
    url.pathname.includes('/user/balance') ||
    url.pathname.includes('/models')
  ) {
    return; // пусть идёт напрямую, без respondWith
  }

  // 2) Методы кроме GET не кэшируем
  if (req.method !== 'GET') return;

  // 3) Только http(s) — пропускаем chrome-extension и т.п.
  if (!url.protocol.startsWith('http')) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      // Есть в кэше — отдаём сразу
      if (cached) return cached;

      // Иначе — сеть
      return fetch(req)
        .then((response) => {
          // Кэшируем только успешные ответы (и не opaque — CDN отдаёт CORS-ok для JS/CSS)
          if (response && (response.ok || response.type === 'opaque')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, clone).catch(() => {});
            });
          }
          return response;
        })
        .catch(() => {
          // Сеть упала и в кэше нет
          // Для навигации (открытие страницы) отдаём index.html
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          // Для остального — пустой ответ, чтобы не падало
          return new Response('', { status: 503, statusText: 'Offline' });
        });
    })
  );
});

// ============================================================
// Сообщения от страницы (например, принудительное обновление)
// ============================================================
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.delete(CACHE_NAME).then(() => {
      if (event.source && event.source.postMessage) {
        event.source.postMessage({ type: 'CACHE_CLEARED' });
      }
    });
  }
});