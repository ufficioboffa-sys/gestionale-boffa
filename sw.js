// Boffa Gestionale: notifiche dell'app e copia dei file per aprirsi anche con rete debole.
// I dati arrivano sempre dal database, mai dalla copia.
const C = 'boffa-gestionale-v3';
const FILES = ['/', '/index.html', '/s.html', '/avvio.js', '/struttura.js', '/config.js', '/accesso.js', '/accesso.css', '/magazzino/mz.css', '/ordini/app.js', '/ordini/app.css', '/magazzino/', '/magazzino/app.js',
  '/manifest.webmanifest', '/assets/logo-riga-bianco.svg', '/assets/icon-192.png', '/assets/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || (u.pathname.startsWith('/s/') ? caches.match('/s.html') : caches.match('/')))));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Boffa Eventi', { body: d.body || '', icon: '/assets/icon-192.png', badge: '/assets/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { for (const c of l) { if (c.url.indexOf(u) === 0 && 'focus' in c) return c.focus(); } return clients.openWindow(u); }));
});
