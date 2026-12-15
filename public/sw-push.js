// Web Push Notification handler imported by Workbox sw.js

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data = { title: 'PadPay Update', body: 'Your room has a new update.', url: '/home', tag: 'padpay-room' };
  try {
    const parsed = event.data.json();
    data = {
      title: parsed.title || data.title,
      body: parsed.body || data.body,
      url: parsed.url || data.url,
      tag: parsed.tag || data.tag,
    };
  } catch {
    data.body = event.data.text() || data.body;
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon.svg',
      badge: '/icon.svg',
      tag: data.tag,
      renotify: true,
      data: { url: data.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/home';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
