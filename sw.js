/* Offline support. The site itself and all word data are saved on the first visit; sound is saved as you play it,
   or a whole level at a time from "Snow and sound". Raise VERSION when you publish changes. */
const VERSION = 'v6', SHELL = 'hsk-shell-' + VERSION, SOUND = 'hsk-audio';
const LV = ['1', '2', '3', '4', '5', '6', '7-9'];
const FILES = ['./', 'index.html', 'resources.html', ...LV.map(n => `hsk${n}.html`), 'manifest.webmanifest', 'assets/style.css', 'assets/app.js', 'assets/account.js', 'assets/config.js', 'assets/snow.js', 'assets/sound.js', 'assets/resources.js',
  'icons/icon-192.png', 'icons/icon-512.png', ...LV.map(n => `data/hsk${n}.js`), ...LV.map(n => `audio/hsk${n}.js`), 'audio/tones.mp3', 'data/course1.js', 'audio/course1.mp3'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hsk-shell-') && x !== SHELL).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/audio\/hsk[^/]+\/\d+\.mp3$/.test(u.pathname)) {
    e.respondWith(caches.open(SOUND).then(async c => { const hit = await c.match(e.request, { ignoreVary: true }); if (hit) return hit; const r = await fetch(e.request); if (r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; }));
    return;
  }
  // Site files: newest from the network when online, the saved copy when not.
  // 'no-cache' asks GitHub whether a file changed instead of trusting the browser's 10-minute copy.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok && r.status === 200) { const k = r.clone(); caches.open(SHELL).then(c => c.put(e.request, k)).catch(() => {}); } return r; })
    .catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
