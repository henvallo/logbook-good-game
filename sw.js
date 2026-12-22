// Service Worker per Logbook Nautico S/Y GOOD GAME (Solaris 64 RS)
// Permette l'apertura e l'uso completo dell'app anche offline / in modalità aereo
// Versione cache: v38 (allineata a index.html v2.4.4)

const CACHE_NAME = 'good-game-logbook-v38';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

// Installazione: mette subito in cache i file principali dell'app e attiva subito il nuovo SW
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Attivazione: elimina le vecchie cache delle versioni precedenti senza mai toccare localStorage
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Intercettazione richieste: Network-First per avere sempre gli ultimi aggiornamenti quando online,
// con fallback immediato alla cache offline quando sei in alto mare / modalità aereo
self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Non intercettare chiamate API a Google Apps Script (sincronizzazione dati)
  if (url.includes('script.google.com') || url.includes('script.googleusercontent.com')) {
    return;
  }

  // Solo richieste GET
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
  );
});
