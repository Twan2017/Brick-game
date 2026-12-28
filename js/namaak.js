// Nagemaakte sets: van deze sets bestaat geen vrij 3D-model. Ze lijken op de set, maar zijn niet de echte bouwwijze.
// data/lijk.json zegt per set wat het wordt: [nummer van een echt model dat erop lijkt, 1 = bijna dezelfde set], of een eigen ontwerp.
import { laadEcht } from './echt.js?v=4';
import { maakModel, palet } from './modellen.js?v=4';
import { PH } from './vormen.js?v=4';

// Geeft het model de kleuren van de set. Zwart (banden), doorzichtig en kleine details blijven zoals ze zijn.
function kleur(l, top, kleuren) {
  const n = new Map(); for (const s of l) { const g = Math.max(1, s.v[1] * s.v[2] * Math.max(1, s.v[3])) ** 0.5; n.set(s.k, (n.get(s.k) || 0) + g); }
  const som = [...n.values()].reduce((a, b) => a + b, 0), vol = top.filter(k => !kleuren[k][2]), over = vol.filter(k => !n.has(k) || n.get(k) < som * 0.08), naar = new Map();
  for (const [k, g] of [...n].sort((a, b) => b[1] - a[1])) if (g > som * 0.07 && !vol.includes(k) && !kleuren[k][2] && kleuren[k][0] !== 'Black' && over.length) naar.set(k, over.shift());
  for (const s of l) if (naar.has(s.k)) s.k = naar.get(s.k);
}
// Heeft het model te weinig stenen, dan komt het op een voetstuk te staan van precies zoveel platen als er over zijn.
function voetstuk(l, n, k) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const s of l) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x + s.v[1]); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z + s.v[2]); }
  const W = Math.ceil(x1 - x0) + 2, D = Math.max(1, Math.ceil((z1 - z0) / 2) + 1), X = Math.floor((x0 + x1) / 2 - W / 2), Z = Math.floor((z0 + z1) / 2 - D), uit = [];
  let lagen = Math.max(1, Math.ceil(n * 3 / (W * D))); while (n > lagen * W * D) lagen++;
  const min = Math.ceil(W / 8), kan = Math.max(1, Math.min(lagen * D, Math.floor(n / min) || 1)), heel = kan >= D && n >= D * min, rijen = heel ? Math.floor(kan / D) * D : kan, h = heel ? rijen / D : 1;
  for (let r = 0; r < rijen; r++) { const a = Math.floor((r + 1) * n / rijen) - Math.floor(r * n / rijen), y = Math.floor(r / D), kort = a < min ? a * 8 : W, b0 = X + Math.floor((W - kort) / 2); for (let i = 0; i < a; i++) { const p = Math.floor(i * kort / a), q = Math.floor((i + 1) * kort / a); uit.push({ v: ['plaat', q - p, 2, 1], k: k[y % k.length], r: 0, x: b0 + p, y, z: Z + 2 * (D - 1 - r % D) }); } }
  // Niet genoeg voor een hele laag: dan een smallere standaard, midden onder het model.
  if (!heel) for (const s of uit) s.z -= Math.floor((D - rijen) / 2) * 2;
  for (const s of l) { s.y += h; if (s.m) s.m.elements[13] += h * PH; } return [...uit, ...l];
}
export async function maakNa(set, wat, W, kleuren) {
  const N = set[5]; if (typeof wat === 'string') return maakModel(wat, palet(set[8], kleuren), kleuren, [], N);
  const [bron, zelfde] = wat, l = await laadEcht(bron, W); if (!zelfde) kleur(l, set[8], kleuren);
  return l.length < N ? voetstuk(l, N - l.length, [set[8].find(k => !kleuren[k][2]) ?? kleuren.findIndex(k => k[0] === 'Light Bluish Gray')]) : l;
}
