// Echte sets, steen voor steen nagebouwd in LDraw-formaat (Official Model Repository, CC BY).
import * as THREE from 'three';
import { PH } from './vormen.js?v=8';

const bundels = new Map(), F = [1, -1, -1]; // LDraw heeft y naar beneden; 20 eenheden = 1 nop
const Q = 100; // hoekpunten staan in stapjes van 0,2 LDU, 1/100 nop
export async function uitpak(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))); }
// Leest het formaat van tools/pak_echt.py.
export async function lees(u) {
  const b = new Uint8Array(await (await uitpak(u)).arrayBuffer()), n = b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24, kop = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); let o = 4 + n;
  const rij = l => { const a = new Uint16Array(l); for (let i = 0; i < l; i++) a[i] = b[o + i] | b[o + l + i] << 8; o += 2 * l; return a; }, zig = v => (v & 1 ? -(v + 1) / 2 : v / 2);
  const nv = kop.vormen.reduce((s, v) => s + v[1], 0), nt = kop.vormen.reduce((s, v) => s + v[2].reduce((q, g) => q + g[1], 0), 0), as = [rij(nv), rij(nv), rij(nv)], dr = rij(nt * 3), vormen = new Map(); let po = 0, io = 0;
  for (const h of kop.vormen) { vormen.set(h[0], { h, as, dr, po, io }); po += h[1]; io += h[2].reduce((s, g) => s + g[1], 0) * 3; }
  if (!kop.n) return { vormen };
  const [v, k, m] = [rij(kop.n), rij(kop.n), rij(kop.n)], t = [0, 1, 2].map(() => { const lo = rij(kop.n), hi = rij(kop.n), a = new Float64Array(kop.n); let s = 0; for (let i = 0; i < kop.n; i++) { s += zig(lo[i] + hi[i] * 65536); a[i] = s / 20; } return a; });
  const l = kop.mat * 9, f = new Uint8Array(l * 4); for (let i = 0; i < l; i++) for (let j = 0; j < 4; j++) f[i * 4 + j] = b[o + j * l + i]; const mat = new Float32Array(f.buffer);
  return { vormen, set: Array.from(v, (w, i) => [w > 32767 ? w - 65536 : w, k[i], t[0][i], t[1][i], t[2][i], ...Array.from({ length: 9 }, (_, j) => mat[j * kop.mat + m[i]])]) };
}
// Vloeiende rondingen, maar scherpe hoeken: normalen worden alleen gemiddeld over bijna vlakke overgangen.
function vorm({ h: [, nv, groepen], as, dr, po, io }) {
  const p = new Float32Array(nv * 3); for (let a = 0; a < 3; a++) { let s = 0; for (let i = 0; i < nv; i++) { const v = as[a][po + i]; s += v & 1 ? -(v + 1) / 2 : v / 2; p[i * 3 + a] = s / Q * F[a]; } }
  const nt = groepen.reduce((s, g) => s + g[1], 0), ix = new Uint16Array(nt * 3); let hoog = 0; for (let i = 0; i < nt * 3; i++) { ix[i] = hoog - dr[io + i]; if (ix[i] === hoog) hoog++; }
  const fn = new Float32Array(nt * 3), bij = Array.from({ length: nv }, () => []);
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = [ix[t * 3] * 3, ix[t * 3 + 1] * 3, ix[t * 3 + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
    fn[t * 3] = uy * wz - uz * wy; fn[t * 3 + 1] = uz * wx - ux * wz; fn[t * 3 + 2] = ux * wy - uy * wx; for (let j = 0; j < 3; j++) bij[ix[t * 3 + j]].push(t);
  }
  const len = t => Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1e-9, delen = []; let t0 = 0;
  for (const [kl, n] of groepen) {
    const pos = new Float32Array(n * 9), nor = new Float32Array(n * 9);
    for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) {
      const T = t0 + t, i = ix[T * 3 + j], k = (t * 3 + j) * 3, L = len(T); let x = 0, y = 0, z = 0;
      for (const s of bij[i]) if ((fn[s * 3] * fn[T * 3] + fn[s * 3 + 1] * fn[T * 3 + 1] + fn[s * 3 + 2] * fn[T * 3 + 2]) / (len(s) * L) > 0.72) { x += fn[s * 3]; y += fn[s * 3 + 1]; z += fn[s * 3 + 2]; }
      const l = Math.hypot(x, y, z) || 1; pos.set([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], k); nor.set([x / l, y / l, z / l], k);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); delen.push([kl, g]); t0 += n;
  }
  const bb = new THREE.Box3().setFromArray(p); return { delen, bb };
}

const BLOK = 48; // zoveel vormen per gedeeld bestand, zie tools/build_echt.py
export async function laadEcht(num, W) {
  const j = await lees(`data/echt/${num}.bin`), uit = [], hoek = new THREE.Vector3(); W.echt ??= new Map();
  const nodig = [...new Set(j.set.filter(s => s[0] >= 0).map(s => Math.floor(s[0] / BLOK)))]; let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < nodig.length) { const n = nodig[i++]; if (!bundels.has(n)) bundels.set(n, lees(`data/vorm/${n}.bin`).catch(e => { bundels.delete(n); throw e; })); bundels.set(n, await bundels.get(n)); } }));
  for (const [v0, k, tx, ty, tz, ...m] of j.set) {
    const v = v0 < 0 ? num + ':' + -v0 : v0; if (!W.echt.has(v)) { W.echt.set(v, vorm((v0 < 0 ? j : bundels.get(Math.floor(v0 / BLOK))).vormen.get(v0))); }
    const M = new THREE.Matrix4().set(...[0, 1, 2].flatMap(i => [...[0, 1, 2].map(j => m[i * 3 + j] * F[i] * F[j]), [tx, ty, tz][i] * F[i] / 20]), 0, 0, 0, 1), { bb } = W.echt.get(v), b = new THREE.Box3();
    for (let i = 0; i < 8; i++) b.expandByPoint(hoek.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(M)); uit.push({ v, k, M, b });
  }
  const al = new THREE.Box3(); for (const s of uit) al.union(s.b); const dx = -(al.min.x + al.max.x) / 2, dz = -(al.min.z + al.max.z) / 2, dy = -al.min.y;
  return uit.map(({ v, k, M, b }) => { M.elements[12] += dx; M.elements[13] += dy; M.elements[14] += dz; return { v: ['ld', b.max.x - b.min.x, b.max.z - b.min.z, (b.max.y - b.min.y) / PH, v], k, r: 0, x: b.min.x + dx, y: (b.min.y + dy) / PH, z: b.min.z + dz, m: M, echt: true }; })
    .sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.z - b.z || a.x - b.x);
}

// Ruimt de eigen vormen van een set op die je niet meer gebruikt.
export function vergeet(num, W) { for (const [k, v] of W.echt) if (typeof k === 'string' && k.startsWith(num + ':')) { v.delen.forEach(d => d[1].dispose()); W.echt.delete(k); } }
