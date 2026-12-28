/*
 * 端末に入れて使う人のための、最小限のオフライン対応。
 * いつも通信を先に試し、つながらないときだけ前に開いた画面を出す。古い画面が残り続けない。
 * 日程の中身（/api/）は扱わない。
 */
const CACHE = 'hidori-1';
const LIMIT = 150;
/** 日程のページはどれも同じ HTML なので、1つだけ残す。番号と鍵（# より後ろ）は、端末の中にも残さない */
const keyOf = (request) => {
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  url.pathname = url.pathname.replace(/^((?:\/[A-Za-z-]+)?\/e)\/[^/]+\/?$/, '$1');
  return url.href;
};
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(['/', '/list']))
      .catch(() => undefined),
  );
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});
async function save(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(keyOf(request), response);
  const keys = await cache.keys();
  await Promise.all(
    keys.slice(0, Math.max(0, keys.length - LIMIT)).map((key) => cache.delete(key)),
  );
}
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== location.origin ||
    url.pathname.startsWith('/api/')
  )
    return;
  event.respondWith(
    fetch(request).then(
      (response) => {
        if (response.ok && !response.redirected)
          event.waitUntil(save(request, response.clone()).catch(() => undefined));
        return response;
      },
      async (error) => {
        const saved = await caches.match(keyOf(request));
        if (saved) return saved;
        throw error;
      },
    ),
  );
});
