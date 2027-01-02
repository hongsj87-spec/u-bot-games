const VER = 'ubot-app-0102-fart';
const FONTS = 'ubot-fonts-v1';
const PRE = [
"./",
"./app-shell.js",
"./emoji/1f308.svg",
"./emoji/1f319.svg",
"./emoji/1f332.svg",
"./emoji/1f333.svg",
"./emoji/1f338.svg",
"./emoji/1f33d.svg",
"./emoji/1f347.svg",
"./emoji/1f349.svg",
"./emoji/1f34b.svg",
"./emoji/1f34c.svg",
"./emoji/1f34e.svg",
"./emoji/1f353.svg",
"./emoji/1f355.svg",
"./emoji/1f36a.svg",
"./emoji/1f370.svg",
"./emoji/1f381.svg",
"./emoji/1f388.svg",
"./emoji/1f389.svg",
"./emoji/1f3a1.svg",
"./emoji/1f3a9.svg",
"./emoji/1f3de.svg",
"./emoji/1f3e0.svg",
"./emoji/1f3eb.svg",
"./emoji/1f418.svg",
"./emoji/1f41c.svg",
"./emoji/1f41d.svg",
"./emoji/1f41f.svg",
"./emoji/1f422.svg",
"./emoji/1f426.svg",
"./emoji/1f42e.svg",
"./emoji/1f430.svg",
"./emoji/1f431.svg",
"./emoji/1f436.svg",
"./emoji/1f437.svg",
"./emoji/1f438.svg",
"./emoji/1f43b.svg",
"./emoji/1f43f.svg",
"./emoji/1f441.svg",
"./emoji/1f444.svg",
"./emoji/1f451.svg",
"./emoji/1f467.svg",
"./emoji/1f476.svg",
"./emoji/1f4a1.svg",
"./emoji/1f4a7.svg",
"./emoji/1f4d6.svg",
"./emoji/1f507.svg",
"./emoji/1f50a.svg",
"./emoji/1f511.svg",
"./emoji/1f512.svg",
"./emoji/1f525.svg",
"./emoji/1f528.svg",
"./emoji/1f529.svg",
"./emoji/1f58a.svg",
"./emoji/1f642.svg",
"./emoji/1f680.svg",
"./emoji/1f686.svg",
"./emoji/1f68c.svg",
"./emoji/1f697.svg",
"./emoji/1f6aa.svg",
"./emoji/1f6cf.svg",
"./emoji/1f914.svg",
"./emoji/1f916.svg",
"./emoji/1f955.svg",
"./emoji/1f95a.svg",
"./emoji/1f95b.svg",
"./emoji/1f980.svg",
"./emoji/1f981.svg",
"./emoji/1f986.svg",
"./emoji/1f989.svg",
"./emoji/1f98a.svg",
"./emoji/1f992.svg",
"./emoji/1f9b6.svg",
"./emoji/1f9c1.svg",
"./emoji/1f9cd.svg",
"./emoji/1f9e6.svg",
"./emoji/1fa99.svg",
"./emoji/1fab4.svg",
"./emoji/2600.svg",
"./emoji/2602.svg",
"./emoji/2615.svg",
"./emoji/26bd.svg",
"./emoji/26f0.svg",
"./emoji/26f5.svg",
"./emoji/270b.svg",
"./emoji/2728.svg",
"./emoji/2757.svg",
"./emoji/2b06.svg",
"./emoji/2b07.svg",
"./emoji/2b50.svg",
"./emoji/LICENSE.txt",
"./games/adventure/",
"./games/adventure2/",
"./games/adventure3/",
"./games/rescue/",
"./games/skystrike/",
"./games/skystrike2d/",
"./games/town/",
"./games/volty/",
"./games/volty2/",
"./games/blaze/",
"./games/blaze-polished/",
"./games/fart/",
"./icons/apple-touch-icon.png",
"./icons/favicon.png",
"./icons/g-adventure.svg",
"./icons/g-rescue.svg",
"./icons/g-sky.svg",
"./icons/g-town.svg",
"./icons/g-volty.png",
"./icons/g-blaze.png",
"./icons/g-fart.png",
"./icons/mk-round.svg",
"./icons/mk-tri.svg",
"./icons/icon-192.png",
"./icons/icon-512.png",
"./icons/icon-maskable-192.png",
"./icons/icon-maskable-512.png",
"./manifest.webmanifest",
"./robots.txt",
"./ubot-emoji.js",
"./ubot-hub.js",
"./ubot-log.js",
"./vendor/three-LICENSE.txt",
"./vendor/three.min.js"
];

// Fetch every file fresh from the server (not the browser's own cache) so a new version never stores old files.
// Three at a time, not all at once: this runs while a game is being played.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => {
    const left = PRE.slice();
    const lane = async () => { for (let u; (u = left.shift());) { const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(u + ' ' + r.status); await c.put(u, r); } };
    return Promise.all([lane(), lane(), lane()]);
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ubot-app-') && k !== VER).map(k => caches.delete(k))))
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
