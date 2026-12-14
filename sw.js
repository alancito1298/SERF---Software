// SERF - service worker sencillo
// Páginas propias: primero red (siempre la versión nueva), y caché solo si no hay conexión.
// Todo se sirve desde el propio hosting. Nunca toca las peticiones a Supabase.
const V = 'serf-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

function guardar(req, res) {
  if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(x => x.put(req, c)); }
  return res;
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => guardar(r, res)).catch(() => caches.match(r)));
  }
});
