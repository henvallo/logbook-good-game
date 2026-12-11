// Service Worker per Logbook Nautico S/Y GOOD GAME (Solaris 64 RS)
// Permette l'apertura e l'uso completo dell'app anche offline / in modalità aereo

const CACHE_NAME = 'good-game-logbook-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

// Installazione: salva nella cache i file principali e le librerie
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('Alcune risorse esterne verranno messe in cache al primo utilizzo:', err);
      });
    })
  );
  self.skipWaiting();
});

// Attivazione: pulizia eventuali cache obsolete
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Intercettazione richieste: Network-First per dati/pagine, con fallback immediato alla Cache offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Escludi le chiamate API verso Google Apps Script dalla cache
  if (event.request.url.includes('script.google.com')) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        const responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});
