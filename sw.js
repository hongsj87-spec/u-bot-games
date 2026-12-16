const VER = 'ubot-app-bdec8b7077';
const FONTS = 'ubot-fonts-v1';
const PRE = [
"./",
"./app-shell.js",
"./games/adventure/",
"./games/adventure2/",
"./games/rescue/",
"./games/skystrike/",
"./games/skystrike2d/",
"./games/town/",
"./icons/apple-touch-icon.png",
"./icons/favicon.png",
"./icons/g-adventure.svg",
"./icons/g-rescue.svg",
"./icons/g-sky.svg",
"./icons/g-town.svg",
"./icons/icon-192.png",
"./icons/icon-512.png",
"./icons/icon-maskable-192.png",
"./icons/icon-maskable-512.png",
"./manifest.webmanifest",
"./robots.txt",
"./ubot-log.js",
"./vendor/three-LICENSE.txt",
"./vendor/three.min.js"
];

// Fetch every file fresh from the server (not the browser's own cache) so a new version never stores old files.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => Promise.all(PRE.map(u =>
    fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return c.put(u, r); })
  ))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VER && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

function fresh(req) {
  // Pages, scripts and the manifest: ask the server first, use the saved copy only when offline or slow.
  if (req.mode === 'navigate') return true;
  const p = new URL(req.url).pathname;
  return /(\/|\.html|\.js|\.webmanifest)$/.test(p) && !/\/vendor\//.test(p);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  if (url.origin !== location.origin) return;

  e.respondWith((async () => {
    const c = await caches.open(VER);
    const key = new Request(url.origin + url.pathname);
    if (fresh(req)) {
      const net = fetch(req.url, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
      const slow = new Promise(res => setTimeout(res, 4000));
      try {
        const r = await Promise.race([net, slow]);
        if (r) return r;
      } catch (err) {}
      const hit = await c.match(key);
      if (hit) return hit;
      try { return await net; } catch (err) {
        if (req.mode === 'navigate') return (await c.match('./')) || Response.error();
        throw err;
      }
    }
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok) c.put(req, r.clone());
    return r;
  })());
});
