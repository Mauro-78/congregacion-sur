// Service worker del portal: permite instalarlo como app y recibir avisos (notificaciones push). No guarda nada en caché.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const base = self.registration.scope;
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'Congregación Sur', {
      body: d.body || '', icon: base + 'icono-192.png', badge: base + 'icono-192.png',
      tag: d.tag || undefined, renotify: !!d.tag, data: { url: base + (d.url || '') }
    }),
    (self.navigator && self.navigator.setAppBadge) ? self.navigator.setAppBadge().catch(() => {}) : null
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if (c.url.split('?')[0] === url.split('?')[0] && 'focus' in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
