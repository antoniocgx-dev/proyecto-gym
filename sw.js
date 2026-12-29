const CACHE = 'gym-registro-v1';
const ARCHIVOS = ['./', './index.html', './estilos.css', './datos.js', './catalogo.js', './iconos.js', './rutinas.js', './sesiones.js', './resumen.js', './app.js', './manifest.webmanifest', './icono.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Red primero: los cambios llegan al recargar; sin red, se usa la copia guardada
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request))
  );
});
