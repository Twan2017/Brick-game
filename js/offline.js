// Offline spelen: het spel bewaart zichzelf (sw.js) en kan alle 3D-sets in één keer ophalen.
export const kan = 'serviceWorker' in navigator && 'caches' in self && isSecureContext;
export const pak = { bezig: false, stop: false, klaar: 0, totaal: 0, fout: '' };
const vol = u => new URL(u, document.baseURI).href;
export function start() {
  if (!kan) return; const eerste = !navigator.serviceWorker.controller;
  // Bij het eerste bezoek is de getoonde set al geladen voordat er bewaard werd: haal die nog eens op, dan staat hij er ook.
  if (eerste) navigator.serviceWorker.addEventListener('controllerchange', () => { for (const r of performance.getEntriesByType('resource')) if (/\/data\/(echt|vorm|lijst|delen)\//.test(r.name)) fetch(r.name).catch(() => {}); }, { once: true });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(e => console.warn('Offline bewaren lukt hier niet:', e));
}
const kist = async () => { await navigator.serviceWorker.ready; const n = (await caches.keys()).filter(k => k.startsWith('brick-sets-')).sort().at(-1); return caches.open(n || (await (await fetch('sw.js')).text()).match(/brick-sets-\d+/)[0]); };
async function lijst(ix, klein) { const r = await (await fetch('data/offline.json')).json(), rij = (m, n) => Array.from({ length: n }, (_, i) => m(i)); Object.assign(pak, { mb: r.mb, mbklein: r.mbklein }); return [...rij(i => `data/vorm/${i}.bin`, r.vorm), ...(klein ? r.klein : Object.keys(ix)).map(n => `data/echt/${n}.bin`), ...(klein ? [] : rij(i => `data/dozen/${String(i).padStart(2, '0')}.bin`, r.dozen))].map(vol); }
// Welke 3D-sets staan op dit apparaat?
export async function aanwezig() {
  const uit = new Set(); if (!kan) return uit;
  for (const k of (await caches.keys()).filter(k => k.startsWith('brick-sets-'))) for (const q of await (await caches.open(k)).keys()) { const m = q.url.match(/data\/echt\/([^/]+)\.bin$/); if (m) uit.add(decodeURIComponent(m[1])); }
  return uit;
}
export async function stand(ix) { const c = await kist(), er = new Set((await c.keys()).map(q => q.url)), l = await lijst(ix), k = await lijst(ix, true); return { klaar: l.filter(u => er.has(u)).length, totaal: l.length, kleinAf: k.every(u => er.has(u)) }; }
export async function haalAlles(ix, meld, klein = false) {
  if (pak.bezig) return; Object.assign(pak, { bezig: true, stop: false, fout: '', gelukt: false });
  try {
    navigator.storage?.persist?.().catch(() => {}); const c = await kist(), l = await lijst(ix, klein), er = new Set((await c.keys()).map(q => q.url)), rest = l.filter(u => !er.has(u)); pak.totaal = l.length; pak.klaar = l.length - rest.length; meld(); let i = 0;
    const een = async u => { for (let p = 0; ; p++) { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); await c.put(u, r); return; } catch (e) { if (p > 1 || e.name === 'QuotaExceededError') throw e; await new Promise(k => setTimeout(k, 800 * (p + 1))); } } };
    await Promise.all(Array.from({ length: 5 }, async () => { while (i < rest.length && !pak.stop) { const u = rest[i++]; try { await een(u); } catch (e) { pak.stop = true; throw e; } pak.klaar++; meld(); } }));
  } catch (e) { console.error(e); pak.fout = e.name === 'QuotaExceededError' ? 'Er is te weinig ruimte op je apparaat.' : 'Het downloaden is gestopt. Kijk of je internet hebt en probeer het opnieuw. Wat er al is, blijft bewaard.'; }
  pak.gelukt = !pak.fout && !pak.stop; const s = await stand(ix).catch(() => null); if (s) Object.assign(pak, s); pak.bezig = false; meld();
}
export async function wisAlles() { pak.stop = true; for (const k of await caches.keys()) if (k.startsWith('brick-sets-')) { const c = await caches.open(k); for (const q of await c.keys()) await c.delete(q); } }
