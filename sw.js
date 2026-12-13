/* دروس الفجر — service worker
   Cache-first for the app shell, network-first for data/app-data.json.
   Bump VERSION when shell files change. */

const VERSION = 'fajr-hub-v2';
const SHELL_CACHE = `${VERSION}-shell`;
const DATA_CACHE = `${VERSION}-data`;

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/app.js',
  './assets/js/core.js',
  './assets/js/store.js',
  './assets/js/thumbnails.js',
  './assets/js/cards.js',
  './assets/js/forms.js',
  './assets/js/projection.js',
  './assets/js/views/rules.js',
  './assets/cards/layout.json',
  './assets/img/icon-192.png',
  './assets/img/icon-512.png',
  './assets/img/emblem.png',
  './assets/img/bg.webp',
  './assets/fonts/HacenAlgeriaHD.ttf',
  './assets/fonts/HacenAlgeria.ttf',
  './assets/fonts/HacenAlgeria-Bold.ttf'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL.map(async (url) => {
      try {
        await cache.add(new Request(url, { cache: 'reload' }));
      } catch (err) {
        // Optional shell files (for example a view not written yet) must not block install.
        console.warn('[sw] skipped', url, err && err.message);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key !== SHELL_CACHE && key !== DATA_CACHE && key.startsWith('fajr-hub-'))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('/data/app-data.json')) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(shellFirst(request));
    return;
  }
  // Code and styles must update on deploy: network-first with cache fallback.
  if (request.destination === 'script' || request.destination === 'style'
      || request.destination === 'worker' || url.pathname.endsWith('.webmanifest')) {
    event.respondWith(networkFirstAsset(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});

async function networkFirstAsset(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await caches.match(request);
    return cached || new Response('', { status: 504, statusText: 'offline' });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(DATA_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    return new Response('{"error":"offline"}', {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
}

async function shellFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const index = await caches.match('./index.html');
  if (index) return index;
  try {
    return await fetch(request);
  } catch (err) {
    return new Response('غير متصل', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: false });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    return new Response('', { status: 504, statusText: 'offline' });
  }
}
