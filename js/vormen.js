// Alle steenvormen: naam, welke vakjes ze innemen en hun 3D-model.
// Maten: 1 nop = 1 eenheid, 1 plaat hoog = 0,4 eenheid.
import * as THREE from 'three';

export const PH = 0.4;
const G = 0.018; // kiertje tussen stenen

const NAMEN = {
  steen: 'Steen', plaat: 'Plaat', tegel: 'Tegel', bouwplaat: 'Bouwplaat', schuin: 'Dakpan', oschuin: 'Omgekeerde dakpan',
  nok: 'Dubbele dakpan', kaas: 'Schuine tegel', bol: 'Gebogen steen', rsteen: 'Ronde steen', rplaat: 'Ronde plaat',
  rtegel: 'Ronde tegel', kegel: 'Kegel', schotel: 'Schotel', raam: 'Raam', deur: 'Deur', paneel: 'Paneel', hek: 'Hek',
  boog: 'Boog', wig: 'Wigplaat', wigl: 'Wigplaat links', wigr: 'Wigplaat rechts', hoeksteen: 'Hoeksteen',
  hoekplaat: 'Hoekplaat', springer: 'Plaat met 1 nop', gatsteen: 'Steen met gaten', balk: 'Techniekbalk', as: 'As',
  pen: 'Pen', staaf: 'Staaf', bloem: 'Bloem', blad: 'Bladeren', wiel: 'Wiel', band: 'Band', dsteen: 'Grote steen',
  dplaat: 'Grote plaat', pop: 'Poppetje', rad: 'Autowiel',
};
export const GROEPEN = [
  ['Alles', null],
  ['Stenen', ['steen', 'hoeksteen', 'gatsteen', 'rsteen', 'dsteen', 'boog']],
  ['Platen', ['plaat', 'hoekplaat', 'springer', 'bouwplaat', 'rplaat', 'wig', 'wigl', 'wigr', 'dplaat', 'tegel', 'rtegel']],
  ['Daken', ['schuin', 'oschuin', 'nok', 'kaas', 'bol', 'kegel', 'schotel']],
  ['Ramen', ['raam', 'deur', 'paneel', 'hek']],
  ['Techniek', ['rad', 'wiel', 'band', 'balk', 'as', 'pen', 'staaf']],
  ['Groen', ['bloem', 'blad']],
  ['Poppetjes', ['pop']],
];

export function naam([k, w, d, h]) {
  if (k === 'ld') return 'Onderdeel';
  if (k === 'pop' || k === 'bloem') return NAMEN[k];
  if (k === 'as' || k === 'pen' || k === 'staaf') return `${NAMEN[k]} ${w}`;
  if (k === 'wiel' || k === 'band' || k === 'rad') return `${NAMEN[k]} ${d}×${w}`;
  const std = { steen: 3, plaat: 1, hoeksteen: 3, rsteen: 3, gatsteen: 3, dsteen: 6, dplaat: 2 }[k] ?? 0;
  const hoog = std && h !== std && h > 1 ? `, ${+(h / 3).toFixed(1)} hoog`.replace('.', ',') : '';
  return `${NAMEN[k]} ${Math.min(w, d)}×${Math.max(w, d)}${hoog}`;
}

// Is vakje (x, y, z) van de ongedraaide vorm gevuld?
function vast([k, w, d, h], x, y, z) {
  if (k === 'hoeksteen' || k === 'hoekplaat') return !(x >= w / 2 && z >= d / 2);
  if (k === 'boog') return y === h - 1 || x === 0 || x === w - 1;
  return true;
}
export function maat([, w, d, h], r) { return r % 2 ? [d, w, h] : [w, d, h]; }
export function vakjes(v, r) {
  const [, w, d, h] = v, uit = [];
  for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    if (!vast(v, x, y, z)) continue;
    let a = x, b = z, ww = w, dd = d;
    for (let i = 0; i < r; i++) { [a, b] = [b, ww - 1 - a]; [ww, dd] = [dd, ww]; }
    uit.push([a, y, b]);
  }
  return uit;
}

function voegSamen(lijst) {
  const delen = lijst.map(g => (g.index ? g.toNonIndexed() : g));
  const n = delen.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of delen) {
    pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o);
    o += g.attributes.position.count * 3;
  }
  const uit = new THREE.BufferGeometry();
  uit.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  uit.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  uit.computeBoundingSphere();
  return uit;
}

// Blok met afgeschuinde randen, zodat het licht op de kanten glimt.
function doos(x0, x1, y0, y1, z0, z1) {
  const c = Math.min(0.045, (x1 - x0) / 5, (y1 - y0) / 5, (z1 - z0) / 5), s = new THREE.Shape();
  s.moveTo(x0 + c, y0 + c); s.lineTo(x1 - c, y0 + c); s.lineTo(x1 - c, y1 - c); s.lineTo(x0 + c, y1 - c);
  return new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * c, bevelThickness: c, bevelSize: c, bevelSegments: 1 }).translate(0, 0, z0 + c);
}
const knop = (r, h, seg) => new THREE.LatheGeometry([[r, 0], [r, h - 0.035], [r - 0.035, h], [0.001, h]].map(p => new THREE.Vector2(...p)), seg);
const cil = (r1, r2, h, x, y, z, seg = 20) => new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y + h / 2, z);
// Zijaanzicht [z, y] uitgerekt over de breedte.
function profiel(punten, w) {
  const s = new THREE.Shape(punten.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(s, { depth: w - 2 * G - 0.06, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1, curveSegments: 10 })
    .rotateY(Math.PI / 2).translate(-w / 2 + G + 0.03, 0, 0);
}
// Bovenaanzicht [x, z] uitgerekt over de hoogte.
function plat(punten, h) {
  const s = new THREE.Shape(punten.map(([x, z]) => new THREE.Vector2(x, -z)));
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

export function model(v, grof) {
  const [k, w, d, h] = v;
  const X = w / 2 - G, Z = d / 2 - G, H = h * PH - G, g = [];
  const seg = grof ? 8 : w * d > 300 ? 8 : w * d > 60 ? 12 : 20;
  const nop = (x, z, y = H, r = 0.3) =>
    g.push(knop(r, 0.19 * r / 0.3, seg).translate(x, y, z));
  const noppen = (test = () => true, y) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (test(i, j)) nop(i + 0.5 - w / 2, j + 0.5 - d / 2, y);
  };
  switch (k) {
    case 'steen': case 'plaat': case 'bouwplaat':
      g.push(doos(-X, X, 0, H, -Z, Z)); noppen(); break;
    case 'dsteen': case 'dplaat':
      g.push(doos(-X, X, 0, H, -Z, Z));
      for (let i = 0; i < w / 2; i++) for (let j = 0; j < d / 2; j++) nop(i * 2 + 1 - w / 2, j * 2 + 1 - d / 2, H, 0.6);
      break;
    case 'springer': g.push(doos(-X, X, 0, H, -Z, Z)); nop(0, 0); break;
    case 'tegel': g.push(doos(-X, X, 0, H, -Z, Z)); break;
    case 'hoeksteen': case 'hoekplaat':
      g.push(doos(-X, X, 0, H, -Z, -G), doos(-X, -G, 0, H, -G, Z)); noppen((i, j) => !(i >= w / 2 && j >= d / 2)); break;
    case 'schuin': {
      const top = d > 1 ? -d / 2 + 1 : -d / 2 + 0.12;
      g.push(profiel([[-Z, 0], [Z, 0], [Z, 0.14], [top, H], [-Z, H]], w)); if (d > 1) noppen((i, j) => j === 0); break;
    }
    case 'kaas': g.push(profiel([[-Z, 0], [Z, 0], [Z, 0.12], [-Z + 0.05, H], [-Z, H]], w)); break;
    case 'nok': g.push(profiel([[-Z, 0], [Z, 0], [Z, 0.14], [0.03, H], [-0.03, H], [-Z, 0.14]], w)); break;
    case 'oschuin': {
      const voet = d > 1 ? -d / 2 + 1 : -d / 2 + 0.3;
      g.push(profiel([[-Z, 0], [voet, 0], [Z, H - 0.2], [Z, H], [-Z, H]], w)); noppen(); break;
    }
    case 'bol': {
      const p = [[-Z, 0], [Z, 0]], voet = 0.12;
      for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push([-Z + 2 * Z * Math.cos(a), voet + (H - voet) * Math.sin(a)]); }
      g.push(profiel(p, w)); break;
    }
    case 'rsteen': case 'rplaat': case 'rtegel':
      g.push(cil(X, X, H, 0, 0, 0, 28));
      if (k !== 'rtegel') noppen((i, j) => Math.hypot(i + 0.5 - w / 2, j + 0.5 - d / 2) + 0.3 <= w / 2); break;
    case 'kegel': g.push(cil(w > 1 ? Math.max(0.42, w / 2 - 0.6) : 0.27, X, H, 0, 0, 0, 28)); nop(0, 0); break;
    case 'schotel': g.push(cil(X, 0.4, H * 0.8, 0, 0, 0, 28), cil(X * 0.4, X, H * 0.2, 0, H * 0.8, 0, 28)); break;
    case 'raam': {
      const t = 0.18;
      g.push(doos(-X, X, 0, t, -Z, Z), doos(-X, X, H - t, H, -Z, Z), doos(-X, -X + t, t, H - t, -Z, Z), doos(X - t, X, t, H - t, -Z, Z));
      if (w > 2) g.push(doos(-0.07, 0.07, t, H - t, -0.1, 0.1));
      if (h > 5) g.push(doos(-X + t, X - t, H / 2 - 0.06, H / 2 + 0.06, -0.1, 0.1));
      noppen(); break;
    }
    case 'deur':
      g.push(doos(-X, X, 0, H, -0.12, 0.12), doos(-X + 0.25, X - 0.25, H * 0.55, H - 0.3, -0.18, 0.18), doos(-X + 0.25, X - 0.25, 0.3, H * 0.45, -0.18, 0.18),
        new THREE.SphereGeometry(0.11, 10, 8).translate(X - 0.15, H * 0.5, 0.2)); break;
    case 'paneel': g.push(doos(-X, X, 0, 0.18, -Z, Z), doos(-X, X, 0.18, H, -Z, -Z + 0.2)); break;
    case 'hek':
      g.push(doos(-X, X, 0, 0.18, -0.2, 0.2), doos(-X, X, H - 0.18, H, -0.12, 0.12));
      for (let i = 0; i <= w * 2; i++) { const x = -X + 0.08 + i * (2 * X - 0.16) / (w * 2); g.push(doos(x - 0.07, x + 0.07, 0.18, H - 0.18, -0.07, 0.07)); }
      break;
    case 'boog': {
      const s = new THREE.Shape(), r = w / 2 - 1, top = Math.max(0.1, H - 0.25);
      s.moveTo(-X, 0); s.lineTo(-r, 0);
      for (let i = 0; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI; s.lineTo(r * Math.cos(a), top * Math.sin(a)); }
      s.lineTo(X, 0); s.lineTo(X, H); s.lineTo(-X, H);
      g.push(new THREE.ExtrudeGeometry(s, { depth: 2 * Z, bevelEnabled: false }).translate(0, 0, -Z)); noppen(); break;
    }
    case 'wig': case 'wigl': case 'wigr': {
      const kant = Math.max(0.5, k === 'wig' ? w / 4 : w / 2);
      const l = k !== 'wigr' ? kant : 0, r = k !== 'wigl' ? kant : 0;
      g.push(plat([[-X, Z], [X, Z], [X, Z - 0.5], [X - r, -Z], [-X + l, -Z], [-X, Z - 0.5]], H));
      noppen((i, j) => { const t = (d - j - 0.5) / d; const x = i + 0.5; return x - 0.35 >= l * t && x + 0.35 <= w - r * t; }); break;
    }
    case 'gatsteen': {
      g.push(doos(-X, X, 0, H, -Z, Z)); noppen();
      for (let i = 1; i < Math.max(2, w); i++) g.push(new THREE.TorusGeometry(0.27, 0.06, 6, 18).translate(w > 1 ? i - w / 2 : 0, H * 0.55, Z), new THREE.TorusGeometry(0.27, 0.06, 6, 18).translate(w > 1 ? i - w / 2 : 0, H * 0.55, -Z));
      break;
    }
    case 'balk': {
      const r = 0.48, s = new THREE.Shape();
      s.absarc(w / 2 - 0.5, r, r, -Math.PI / 2, Math.PI / 2); s.absarc(-w / 2 + 0.5, r, r, Math.PI / 2, Math.PI * 1.5);
      for (let i = 0; i < w; i++) { const p = new THREE.Path(); p.absarc(i + 0.5 - w / 2, r, 0.28, 0, Math.PI * 2, true); s.holes.push(p); }
      g.push(new THREE.ExtrudeGeometry(s, { depth: 2 * r, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -r)); break;
    }
    case 'as': g.push(doos(-X, X, 0.04, 0.38, -0.07, 0.07), doos(-X, X, 0.14, 0.28, -0.18, 0.18)); break;
    case 'pen': g.push(new THREE.CylinderGeometry(0.19, 0.19, 2 * X, 14).rotateZ(Math.PI / 2).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.25, 0.25, 0.12, 14).rotateZ(Math.PI / 2).translate(0, 0.25, 0)); break;
    case 'staaf': g.push(new THREE.CylinderGeometry(0.14, 0.14, 2 * X, 12).rotateZ(Math.PI / 2).translate(0, 0.15, 0)); break;
    case 'bloem':
      g.push(cil(0.12, 0.16, 0.2, 0, 0, 0, 10));
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.push(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 0.5, 1).translate(Math.cos(a) * 0.26, 0.26, Math.sin(a) * 0.26)); }
      nop(0, 0, 0.3, 0.17); break;
    case 'blad':
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if ((i + j) % 2 === 0 || w * d < 4) g.push(new THREE.SphereGeometry(0.62, 9, 6).scale(1, 0.28, 0.8).rotateY(i * 1.3 + j).translate((i + 0.5 - w / 2) * 0.8, 0.18, (j + 0.5 - d / 2) * 0.8));
      nop(0, 0, 0.3); break;
    case 'wiel': case 'band': {
      const R = Math.min(h * PH, d) / 2 - G, sch = new THREE.Shape();
      sch.absarc(0, 0, R, 0, Math.PI * 2);
      if (k === 'band') { const p = new THREE.Path(); p.absarc(0, 0, R * 0.6, 0, Math.PI * 2, true); sch.holes.push(p); }
      else for (let i = 0; i < 5; i++) { const p = new THREE.Path(), a = i / 5 * Math.PI * 2; p.absarc(Math.cos(a) * R * 0.58, Math.sin(a) * R * 0.58, R * 0.2, 0, Math.PI * 2, true); sch.holes.push(p); }
      g.push(new THREE.ExtrudeGeometry(sch, { depth: 2 * X, bevelEnabled: false, curveSegments: 20 }).rotateY(Math.PI / 2).translate(-X, R, 0)); break;
    }
    default: g.push(doos(-X, X, 0, H, -Z, Z));
  }
  return voegSamen(g);
}

// Compleet wiel: band en velg in eigen kleuren.
export function radDelen([, w, d, h]) {
  const X = w / 2 - G, R = Math.min(h * PH, d) / 2 - G, as = g => g.rotateZ(-Math.PI / 2).translate(0, R, 0);
  const band = as(new THREE.LatheGeometry([[R * 0.62, -X], [R * 0.9, -X], [R, -X * 0.65], [R, X * 0.65], [R * 0.9, X], [R * 0.62, X]].map(p => new THREE.Vector2(...p)), 28));
  const velg = [as(new THREE.CylinderGeometry(R * 0.63, R * 0.63, X * 1.5, 24)), as(new THREE.CylinderGeometry(R * 0.2, R * 0.2, X * 2.05, 14))];
  for (let i = 0; i < 5; i++) velg.push(new THREE.BoxGeometry(X * 1.85, R * 0.5, R * 0.16).translate(0, R * 0.32, 0).rotateX(i / 5 * Math.PI * 2).translate(0, R, 0));
  return [voegSamen([band]), voegSamen(velg)];
}

// Een eigen, simpel poppetje: drie losse kleuren (hoofd, lijf, benen).
export const POP = ['pop', 2, 1, 10];
export function popDelen() {
  const benen = voegSamen([doos(-0.62, -0.05, 0, 1.3, -0.3, 0.3), doos(0.05, 0.62, 0, 1.3, -0.3, 0.3), doos(-0.62, -0.05, 0, 0.25, 0.3, 0.46), doos(0.05, 0.62, 0, 0.25, 0.3, 0.46)]);
  const lijf = voegSamen([new THREE.CapsuleGeometry(0.5, 0.7, 6, 16).scale(1.25, 1, 0.72).translate(0, 2.08, 0),
    new THREE.CapsuleGeometry(0.15, 0.75, 4, 10).rotateZ(-0.22).translate(0.76, 2.1, 0.05), new THREE.CapsuleGeometry(0.15, 0.75, 4, 10).rotateZ(0.22).translate(-0.76, 2.1, 0.05)]);
  const hoofd = voegSamen([new THREE.SphereGeometry(0.52, 20, 14).translate(0, 3.35, 0), new THREE.SphereGeometry(0.15, 10, 8).translate(0.9, 1.6, 0.06), new THREE.SphereGeometry(0.15, 10, 8).translate(-0.9, 1.6, 0.06)]);
  const ogen = voegSamen([new THREE.SphereGeometry(0.065, 8, 6).translate(0.17, 3.42, 0.48), new THREE.SphereGeometry(0.065, 8, 6).translate(-0.17, 3.42, 0.48),
    new THREE.TorusGeometry(0.17, 0.028, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 3.26, 0.48)]);
  return [hoofd, lijf, benen, ogen];
}
