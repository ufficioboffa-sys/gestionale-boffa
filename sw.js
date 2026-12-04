// Boffa Gestionale: notifiche dell'app e copia dei file per aprirsi anche con rete debole.
// I dati arrivano sempre dal database, mai dalla copia.
const C = 'boffa-gestionale-v4';
// pagine: sempre dalla rete (così arrivano subito gli aggiornamenti), dalla copia solo senza rete
const PAGINE = ['/', '/magazzino/', '/area/', '/s.html'];
// file con ?v=impronta, font e librerie non cambiano mai a parità di indirizzo: si prendono dalla copia, al volo
const FISSO = u => u.search.startsWith('?v=') || /^\/(fonts|vendor)\//.test(u.pathname);
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(PAGINE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const salva = (req, r) => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (FISSO(u)) { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(x => salva(e.request, x)))); return; }
  e.respondWith(fetch(e.request).then(r => salva(e.request, r))
    .catch(() => caches.match(e.request).then(r => r || (u.pathname.startsWith('/s/') ? caches.match('/s.html') : caches.match(u.pathname.startsWith('/magazzino') ? '/magazzino/' : u.pathname.startsWith('/area') ? '/area/' : '/')))));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Boffa Eventi', { body: d.body || '', icon: '/assets/icon-192.png', badge: '/assets/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { for (const c of l) { if (c.url.indexOf(u) === 0 && 'focus' in c) return c.focus(); } return clients.openWindow(u); }));
});
