// Bewaart Brick-game op het apparaat, zodat het ook zonder internet werkt.
// KERN: het spel zelf. DATA: onderdelenlijsten (de maandelijkse update zet hier de datum). SETS: 3D-sets; verhoog het nummer na tools/build_echt.py.
const KERN = 'brick-kern-1', DATA = 'brick-data-2026-12-29', SETS = 'brick-sets-1', FOTO = 'brick-foto-1', FOTOS = 40;
const BESTANDEN = ['./', 'stijl.css', 'manifest.webmanifest', 'icoon.png', 'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'vendor/fonts/fredoka-500.woff2', 'vendor/fonts/fredoka-700.woff2', 'vendor/fonts/lilita.woff2',
  ...['spel', 'wereld', 'vormen', 'decor', 'echt', 'namaak', 'modellen', 'modellen2', 'bord', 'onderdelen', 'zakjes', 'offline'].map(n => `js/${n}.js`),
  'data/meta.json', 'data/sets.json', 'data/lijk.json', 'data/echt/index.json', 'data/offline.json'];
const hier = new URL('./', self.location).href;

self.addEventListener('install', e => e.waitUntil(caches.open(KERN).then(c => Promise.all(BESTANDEN.map(async u => { const r = await fetch(u, { cache: 'reload' }); if (!r.ok) throw new Error(u); await c.put(new URL(u, hier).href, r); }))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('brick-') && ![KERN, DATA, SETS, FOTO].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Eerst internet, zodat je altijd de nieuwste versie hebt. Duurt dat te lang of lukt het niet, dan de bewaarde versie.
async function netEerst(verzoek, sleutel, naam) {
  const c = await caches.open(naam), oud = await c.match(sleutel);
  const net = fetch(verzoek).then(r => { if (r.ok) c.put(sleutel, r.clone()).catch(() => {}); return r; });
  if (!oud) return net; net.catch(() => {});
  return Promise.race([net.then(r => (r.ok ? r : oud), () => oud), new Promise(k => setTimeout(k, 4000, oud))]).then(r => (r === oud ? oud.clone() : r));
}
async function bewaardEerst(verzoek, sleutel, naam) { const c = await caches.open(naam), oud = await c.match(sleutel); if (oud) return oud; const r = await fetch(verzoek); if (r.ok) c.put(sleutel, r.clone()).catch(() => {}); return r; }
async function foto(verzoek) {
  const c = await caches.open(FOTO), oud = await c.match(verzoek.url); if (oud) return oud; const r = await fetch(verzoek);
  if (r.type === 'opaque' || r.ok) c.put(verzoek.url, r.clone()).then(async () => { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - FOTOS))) await c.delete(k); }).catch(() => {});
  return r;
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return; const u = new URL(q.url);
  if (u.hostname === 'cdn.rebrickable.com') { if (q.mode === 'no-cors' && /\/media\/(sets|thumbs\/sets)\//.test(u.pathname) && !/\/250x250p/.test(u.pathname)) e.respondWith(foto(q)); return; }
  if (!q.url.startsWith(hier)) return; u.search = ''; u.hash = ''; const s = u.href, pad = s.slice(hier.length);
  if (q.mode === 'navigate') { if (pad === '' || pad === 'index.html') e.respondWith(netEerst(q, hier, KERN)); return; }
  if (/^data\/(echt\/(?!index)|vorm\/)/.test(pad)) return e.respondWith(bewaardEerst(q, s, SETS));
  if (pad.startsWith('data/dozen/')) return e.respondWith(netEerst(q, s, SETS));
  if (/^data\/(lijst|delen)\//.test(pad)) return e.respondWith(bewaardEerst(q, s, DATA));
  if (/^(js|vendor|data)\/|^[^/]+\.(css|png|webmanifest)$/.test(pad)) e.respondWith(netEerst(q, s, KERN));
});
