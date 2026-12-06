/* SQLgochi service worker: кэширует статику и офлайн-страницу. */
const VERSION = 'sqlgochi-v2';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(VERSION)
            .then((cache) => cache.addAll([OFFLINE_URL, '/icons/icon.svg', '/manifest.webmanifest']))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
        return;
    }

    // Навигация: сеть, при ошибке — офлайн-страница.
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() =>
                caches.match(OFFLINE_URL).then((cached) => cached ?? Response.error()),
            ),
        );

        return;
    }

    // Статика (сборка, звуки, иконки): cache-first с обновлением в фоне.
    const url = new URL(request.url);
    const isStatic =
        url.pathname.startsWith('/build/') ||
        url.pathname.startsWith('/sounds/') ||
        url.pathname.startsWith('/icons/') ||
        url.pathname === '/manifest.webmanifest';

    if (!isStatic) {
        return;
    }

    event.respondWith(
        caches.match(request).then((cached) => {
            const network = fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(VERSION).then((cache) => cache.put(request, copy));
                    }

                    return response;
                })
                .catch(() => cached ?? Response.error());

            return cached ?? network;
        }),
    );
});


self.addEventListener('push', (event) => {
    let payload = {};

    try {
        payload = event.data ? event.data.json() : {};
    } catch {
        payload = { title: 'SQLgochi', body: event.data?.text?.() ?? '' };
    }

    const title = payload.title || 'SQLgochi';
    const options = {
        body: payload.body || '',
        icon: '/icons/icon.svg',
        badge: '/icons/icon.svg',
        tag: payload.tag || 'sqlgochi',
        data: { url: payload.url || '/dashboard' },
    };

    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = event.notification.data?.url || '/dashboard';

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
            for (const client of clients) {
                if ('focus' in client) {
                    client.navigate(url);
                    return client.focus();
                }
            }

            return self.clients.openWindow(url);
        }),
    );
});
