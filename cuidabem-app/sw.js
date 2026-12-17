/* CuidaBem — service worker para funcionamento offline */
const CACHE_NAME = 'cuidabem-v12';

const APP_FILES = [
  './index.html',
  './cuidabem_gest_o_de_cuidadores_domiciliares.html',
  './manifest.webmanifest',
  './cuidabem-offline/alarm-native.js',
  './cuidabem-offline/icon.svg',
  './cuidabem-offline/avatar-placeholder.svg',
  './cuidabem-offline/vendor/tailwind.js',
  './cuidabem-offline/vendor/html2pdf.bundle.min.js',
  './cuidabem-offline/vendor/inter.css',
  './cuidabem-offline/vendor/inter-latin.woff2',
  './cuidabem-offline/vendor/phosphor/regular/style.css',
  './cuidabem-offline/vendor/phosphor/regular/Phosphor.woff2',
  './cuidabem-offline/vendor/phosphor/bold/style.css',
  './cuidabem-offline/vendor/phosphor/bold/Phosphor-Bold.woff2',
  './cuidabem-offline/vendor/phosphor/fill/style.css',
  './cuidabem-offline/vendor/phosphor/fill/Phosphor-Fill.woff2',
  './cuidabem-offline/vendor/phosphor/thin/style.css',
  './cuidabem-offline/vendor/phosphor/thin/Phosphor-Thin.woff2',
  './cuidabem-offline/vendor/phosphor/light/style.css',
  './cuidabem-offline/vendor/phosphor/light/Phosphor-Light.woff2',
  './cuidabem-offline/vendor/phosphor/duotone/style.css',
  './cuidabem-offline/vendor/phosphor/duotone/Phosphor-Duotone.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Navegação: rede primeiro para buscar atualizações; cache como fallback offline.
  if (event.request.mode === 'navigate') {
    const offlineFallback = () => caches.match(event.request)
      .then((cached) => cached || caches.match('./cuidabem_gest_o_de_cuidadores_domiciliares.html'));
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Proxy/servidor fora do ar pode responder 502 em vez de rejeitar o fetch.
          if (!response || !response.ok) return offlineFallback();
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(offlineFallback)
    );
    return;
  }

  // Assets locais: cache primeiro (rápido e funciona sem rede).
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
    })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SHOW_NOTIFICATION') {
    event.waitUntil(
      self.registration.showNotification(data.title, {
        body: data.body,
        tag: data.tag,
        icon: './cuidabem-offline/icon.svg',
        badge: './cuidabem-offline/icon.svg'
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const existing = list.find((c) => c.url.includes('cuidabem'));
      if (existing) return existing.focus();
      return clients.openWindow('./cuidabem_gest_o_de_cuidadores_domiciliares.html');
    })
  );
});

