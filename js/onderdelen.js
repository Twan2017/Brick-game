// Echte onderdelenlijsten en onderdeelfoto's (Rebrickable).
const PER = 2500, LIJSTEN = 64, CDN = 'https://cdn.rebrickable.com/media/thumbs/parts/';
const delen = new Map(), lijsten = new Map(), staalKlaar = new Map();
const haal = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); };
const blok = n => { if (!delen.has(n)) delen.set(n, haal(`data/delen/${String(n).padStart(2, '0')}.json`).then(d => { delen.set(n, d); return d; }, e => { delen.delete(n); throw e; })); return delen.get(n); };
export const deel = d => (d < 0 ? ['Onderdeel zonder gegevens', -1, 0] : delen.get(Math.floor(d / PER))[d % PER]);
// Geeft precies N onderdelen: elke steen uit de doos, in een vaste, door elkaar gehusselde volgorde.
export async function onderdelen(num, N) {
  let h = 0; for (const c of num) h = (h * 31 + c.charCodeAt(0)) >>> 0; const v = h % LIJSTEN;
  if (!lijsten.has(v)) lijsten.set(v, await haal(`data/lijst/${String(v).padStart(2, '0')}.json`));
  const l = lijsten.get(v)[num] || [], hoop = []; for (let i = 0; i < l.length; i += 2) for (let n = l[i + 1]; n > 0; n -= 4) hoop.push([l[i], Math.min(4, n)]);
  let z = (h % 2147483646) + 1; for (let i = hoop.length - 1; i > 0; i--) { z = z * 16807 % 2147483647; const j = z % (i + 1); [hoop[i], hoop[j]] = [hoop[j], hoop[i]]; }
  const uit = hoop.flatMap(([d, n]) => Array(n).fill(d)).slice(0, N); while (uit.length < N) uit.push(-1);
  await Promise.all([...new Set(uit.filter(d => d >= 0).map(d => Math.floor(d / PER)))].map(blok)); return uit;
}
let mis = 0, goed = false;
export const gelukt = () => { goed = true; };
export const mislukt = () => { mis++; };
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Laadt de foto niet, dan een kaartje met de echte naam en kleur.
export function staal(d, hex) {
  if (!staalKlaar.has(d)) {
    const [naam, k] = deel(d), kl = k < 0 ? '#9aa7b0' : hex(k), p = [1, 3, 5].map(i => parseInt(kl.slice(i, i + 2), 16)), licht = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11 > 140, r = [''];
    for (const w of naam.split(' ')) { if ((r.at(-1) + ' ' + w).length > 17 && r.at(-1)) { if (r.length === 4) { r[3] += '…'; break; } r.push(w.slice(0, 17)); } else r[r.length - 1] = (r.at(-1) + ' ' + w).trim().slice(0, 17); }
    staalKlaar.set(d, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250"><rect width="250" height="250" fill="${kl}"/><g font-family="sans-serif" font-size="25" font-weight="700" text-anchor="middle" fill="${licht ? '#22180e' : '#fff'}">${r.map((t, i) => `<text x="125" y="${134 + (i - (r.length - 1) / 2) * 32}">${esc(t)}</text>`).join('')}</g></svg>`));
  }
  return staalKlaar.get(d);
}
export function deelFoto(d, hex) { const f = deel(d)[2]; return !f || (mis >= 4 && !goed) ? staal(d, hex) : CDN + (typeof f === 'number' ? `elements/${f}.jpg` : f) + '/250x250p.jpg'; }
