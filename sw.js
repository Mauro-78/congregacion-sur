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
// Al tocar un aviso se usa una ventana del portal que ya esté abierta, para no ir sumando ventanas.
// Solo se cambia de página si está en el inicio o en el Programa: en las demás apps puede haber algo a medio escribir.
const pagina = u => new URL(u).pathname.replace(/index\.html$/, '');
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const base = self.registration.scope, inicio = pagina(base);
  const url = (e.notification.data && e.notification.data.url) || base;
  e.waitUntil((async () => {
    const cs = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(base));
    const misma = cs.find(c => pagina(c.url) === pagina(url));
    if (misma) return misma.focus();
    const libre = cs.find(c => pagina(c.url) === inicio) || cs.find(c => pagina(c.url) === inicio + 'programa.html');
    if (libre) {
      try { const c = await libre.navigate(url); if (c) return await c.focus(); } catch (x) {}
    }
    return self.clients.openWindow(url);
  })());
});
