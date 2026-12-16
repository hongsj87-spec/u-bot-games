const VER = 'ubot-app-20b2183710';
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
"./vendor/three-LICENSE.txt",
"./vendor/three.min.js"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(PRE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VER && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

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
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      if (req.mode === 'navigate') return (await c.match('./')) || Response.error();
      throw err;
    }
  })());
});
