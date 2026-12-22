
const CACHE_NAME = 'cmt-basketball-v5';

const APP_FILES = [
  './index.html',
  './manifest.json',
  './app-icon.png',
  './apple-touch-icon.png',
  './cmt-logo.png.png'
];

const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';

const appURL = new URL(
  './index.html',
  self.registration.scope
).href;

// INSTALL
self.addEventListener('install', event => {

  event.waitUntil((async () => {

    const cache = await caches.open(CACHE_NAME);

    await cache.addAll([
      new Request(appURL, {cache:'reload'}),
      new Request(SDK, {cache:'reload'})
    ]);

    await Promise.allSettled(
      APP_FILES.slice(1).map(path =>
        cache.add(
          new Request(
            new URL(path, self.registration.scope),
            {cache:'reload'}
          )
        )
      )
    );

    await self.skipWaiting();

  })());

});

// ACTIVATE
self.addEventListener('activate', event => {

  event.waitUntil((async () => {

    for (const name of await caches.keys()) {

      if (
        name.startsWith('cmt-basketball-') &&
        name !== CACHE_NAME
      ) {
        await caches.delete(name);
      }

    }

    await self.clients.claim();

  })());

});

// FETCH
self.addEventListener('fetch', event => {

  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  const root = new URL(self.registration.scope);

  const isAppPage =
    request.mode === 'navigate' &&
    (
      url.pathname === root.pathname ||
      url.pathname === new URL(appURL).pathname
    ) &&
    url.origin === root.origin;

  const isAsset =
    request.url === SDK ||
    APP_FILES.slice(1).some(path =>
      request.url === new URL(path, root).href
    );

  // Do not cache cloud database requests.
  if (!isAppPage && !isAsset) return;

  event.respondWith((async () => {

    const cache = await caches.open(CACHE_NAME);

    const key = isAppPage ? appURL : request;

    try {

      const response = await fetch(
        request,
        {cache:'no-cache'}
      );

      if (response.ok) {

        await cache.put(key, response.clone());

        return response;

      }

      return (await cache.match(key)) || response;

    } catch (error) {

      return (await cache.match(key)) ||
        Response.error();

    }

  })());

});
