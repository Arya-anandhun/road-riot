// Road Riot offline helper (GitHub Pages build only; registered from the page by the <!--@rr:pwa--> block).
// The game page is fetched fresh whenever there is internet (so updates show up at once) and comes from the cache when
// offline. Pictures, sounds, icons and the two fonts are kept after their first download and refreshed in the background.
// The live weather (Open-Meteo) is never cached.
const CACHE = 'road-riot-v1';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('road-riot-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function pageFirst(req){
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) c.put('./', res.clone());
    return res;
  } catch (e) {
    return (await c.match('./')) || Response.error();
  }
}
async function keepAndRefresh(req, e){
  const c = await caches.open(CACHE), hit = await c.match(req);
  const fresh = fetch(req).then(res => { if (res.status === 200 || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => null);
  if (hit){ e.waitUntil(fresh); return hit; }
  return (await fresh) || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === location.origin) return e.respondWith(pageFirst(req));
  if (url.origin === location.origin && url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return e.respondWith(keepAndRefresh(req, e));
  if (FONT_HOSTS.includes(url.hostname)) return e.respondWith(keepAndRefresh(req, e));
});
