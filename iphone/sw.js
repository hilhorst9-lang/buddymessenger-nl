// Alleen voor meldingen; bewaart niets en houdt geen oude versie vast.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.title || 'Buddy Messenger', { body: d.body || '', tag: (d.bel ? 'bel' : 'c') + (d.conv || 0), renotify: true, icon: '/iphone/icoon-180.png', data: { conv: d.conv | 0 } })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const conv = e.notification.data?.conv | 0; e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (l[0]) { l[0].postMessage({ conv }); return l[0].focus(); } return self.clients.openWindow('/iphone/' + (conv ? '?conv=' + conv : '')); })()); });
