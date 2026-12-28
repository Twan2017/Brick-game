// De speelkamer: houten bureau, muur, raam, kast en spulletjes. Plus de doos en de zakjes.
import * as THREE from 'three';
import { HALF } from './wereld.js?v=4';

export const KAMERS = [
  { naam: 'Mint', prijs: 0, muur: '#3fc1ad', baan: '#4fcfbb', hout: ['#e9a95c', '#dd9849', '#c98338'] },
  { naam: 'Koraal', prijs: 100, muur: '#ff8f77', baan: '#ff9f89', hout: ['#f0c48a', '#e6b574', '#d29d5a'] },
  { naam: 'Citroen', prijs: 200, muur: '#ffcf3d', baan: '#ffd95f', hout: ['#c98a52', '#bb7b44', '#a56834'] },
  { naam: 'Oceaan', prijs: 300, muur: '#3b8df0', baan: '#4e9bf5', hout: ['#f3d3a2', '#e9c58e', '#d6ad71'] },
  { naam: 'Snoep', prijs: 400, muur: '#ff86bf', baan: '#ff98ca', hout: ['#fff0e2', '#f7e2cf', '#e8cbb1'] },
  { naam: 'Nacht', prijs: 500, muur: '#3a3f8f', baan: '#454aa0', hout: ['#9a6240', '#8b5535', '#754428'] },
];
const doek = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const mat = (k, r = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color: k, roughness: r, ...x });
let zaad = 7; const toeval = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; };

export function kamer(w, K) {
  zaad = 7; if (w.kamer) w.scene.remove(w.kamer); const g = w.kamer = new THREE.Group(); w.scene.add(g); g.scale.setScalar(w.f || 1); w.scene.background = new THREE.Color(K.muur);
  const m = (geo, stof, x, y, z, schaduw = true) => { const q = new THREE.Mesh(geo, stof); q.position.set(x, y, z); q.castShadow = schaduw; q.receiveShadow = true; g.add(q); return q; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cil = (a, b, h, s = 28) => new THREE.CylinderGeometry(a, b, h, s), bol = (r) => new THREE.SphereGeometry(r, 24, 16);
  // Bureau van planken
  const hout = doek(1024, 1024, c => {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = K.hout[i % 2]; c.fillRect(0, i * 256, 1024, 256); c.strokeStyle = K.hout[2]; c.globalAlpha = 0.22; c.lineWidth = 3;
      for (let j = 0; j < 9; j++) { const y = i * 256 + 18 + toeval() * 220, a = 4 + toeval() * 14; c.beginPath(); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / 1024 * 6.283 * 2 + j) * a); c.stroke(); }
      for (let j = 0; j < 2; j++) { const x = toeval() * 900 + 60, y = i * 256 + 60 + toeval() * 130; for (let r = 5; r < 26; r += 7) { c.beginPath(); c.ellipse(x, y, r * 2, r, 0, 0, 7); c.stroke(); } }
      c.globalAlpha = 0.75; c.fillStyle = K.hout[2]; c.fillRect(0, i * 256, 1024, 6); c.globalAlpha = 1;
    }
  }); hout.wrapS = hout.wrapT = THREE.RepeatWrapping; hout.repeat.set(3, 2.4);
  const h2 = hout.clone(); h2.repeat.set(2, 0.12);
  m(box(260, 2, 150), [0, 0, 1, 0, 0, 0].map(q => new THREE.MeshStandardMaterial({ map: hout, roughness: 0.55 })), 0, -1.42, 38, false);
  // Muur met banen
  const muur = doek(256, 16, c => { c.fillStyle = K.muur; c.fillRect(0, 0, 256, 16); c.fillStyle = K.baan; c.fillRect(0, 0, 128, 16); }); muur.wrapS = THREE.RepeatWrapping; muur.repeat.set(26, 1);
  m(new THREE.PlaneGeometry(420, 200), new THREE.MeshStandardMaterial({ map: muur, roughness: 0.95, emissive: '#fff', emissiveMap: muur, emissiveIntensity: 0.28 }), 0, 60, -37, false);
  m(box(420, 4, 1), mat('#fff'), 0, 1.4, -36.4, false);
  // Raam
  const wit = mat('#fff', 0.5), lucht = doek(256, 256, c => { const q = c.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#3fa9f5'); q.addColorStop(1, '#d9f3ff'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff'; for (const [x, y, r] of [[60, 90, 22], [84, 80, 28], [112, 92, 20], [176, 150, 18], [196, 142, 24], [218, 152, 16]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#6cc24a'; c.beginPath(); c.ellipse(70, 262, 130, 44, 0, 0, 7); c.fill(); c.fillStyle = '#57ad3d'; c.beginPath(); c.ellipse(220, 268, 110, 50, 0, 0, 7); c.fill(); });
  m(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: lucht, toneMapped: false }), 33, 31, -36.6, false);
  for (const [a, b, x, y] of [[29, 1.8, 33, 44.5], [29, 1.8, 33, 17.5], [1.8, 28.6, 19.4, 31], [1.8, 28.6, 46.6, 31], [26, 1, 33, 31], [1, 26, 33, 31]]) m(box(a, b, 1.6), wit, x, y, -36, false);
  m(box(32, 1.2, 4), wit, 33, 16.4, -35);
  // Kast aan de muur met dozen en boeken
  const plank = new THREE.MeshStandardMaterial({ map: h2, roughness: 0.6 }), kl = ['#ff5a4d', '#ffc928', '#2f8ff0', '#44c767', '#a05be0', '#ff8c2e', '#fff'];
  for (const [y, x0, n] of [[20, -44, 7], [34, -40, 6]]) {
    m(box(34, 1.2, 6.5), plank, x0 + 12, y, -33.4);
    let x = x0 - 3; for (let i = 0; i < n; i++) { const b = i % 3 === 2 ? 1.6 : 4 + toeval() * 1.5, h = i % 3 === 2 ? 7 + toeval() * 2 : 5.5 + toeval() * 2; const q = m(box(b, h, 4.6), mat(kl[(i * 3 + (y | 0)) % 7], 0.45), x + b / 2, y + 0.6 + h / 2, -33); if (i % 3 !== 2) m(box(b * 0.7, h * 0.45, 0.1), mat('#fff', 0.5), x + b / 2, y + 0.9 + h * 0.58, -30.65, false); x += b + 0.5; }
  }
  // Bureaulamp
  const rood = mat('#ff5a4d', 0.35), gr = mat('#e8edf2', 0.3, { metalness: 0.4 });
  m(cil(4, 4.6, 1.2), rood, -33, 0.2, -20); const a1 = m(cil(0.45, 0.45, 17, 12), gr, -35.5, 8.4, -20); a1.rotation.z = 0.32; const a2 = m(cil(0.45, 0.45, 15, 12), gr, -32.6, 21.2, -19); a2.rotation.z = -0.95; m(bol(1), rood, -38.2, 16.6, -20);
  const kap = m(new THREE.CylinderGeometry(1.6, 5.4, 6.4, 28, 1, true), mat('#ff5a4d', 0.35, { side: THREE.DoubleSide }), -25.4, 24, -18); kap.rotation.z = 0.55; const peer = m(bol(1.8), new THREE.MeshBasicMaterial({ color: '#fff3b8' }), -24.6, 22.3, -18, false); peer.castShadow = false;
  // Plant
  m(cil(4.4, 3.2, 6.6), mat('#fff', 0.35), 33, 2.9, -19); m(cil(4, 4, 0.4), mat('#6b4226', 0.9), 33, 6.1, -19, false);
  for (let i = 0; i < 16; i++) { const q = new THREE.Mesh(bol(1), mat(i % 3 ? '#35b04f' : '#57cb63', 0.5)), a = i * 2.4, s = 0.4 + (i / 16) * 0.7; q.scale.set(1.5, 0.35, 5.2); q.position.set(33 + Math.sin(a) * 3.6 * s, 9.5 + (1 - s) * 9, -19 + Math.cos(a) * 3.6 * s); q.rotation.set(-0.95 + s * 0.65, a, 0, 'YXZ'); q.castShadow = true; g.add(q); }
  // Pennenbak en beker
  m(cil(2.2, 2.2, 5.4), mat('#2f8ff0', 0.35), 23.5, 2.3, -25); for (let i = 0; i < 5; i++) { const p = m(cil(0.42, 0.42, 9, 8), mat(kl[i], 0.4), 23.5 + Math.cos(i * 1.3) * 1.1, 6.6, -25 + Math.sin(i * 1.3) * 1.1); p.rotation.z = Math.cos(i * 1.3) * -0.17; const t = m(new THREE.ConeGeometry(0.42, 1.2, 8), mat('#f6d6a8'), 0, 0, 0); t.position.copy(p.position).add(new THREE.Vector3(0, 5.1, 0).applyEuler(p.rotation)); t.rotation.copy(p.rotation); }
  m(cil(2.3, 2, 4.4), mat('#ffc928', 0.3), -23, 1.8, -27); const oor = m(new THREE.TorusGeometry(1.2, 0.32, 10, 20), mat('#ffc928', 0.3), -20.6, 1.9, -27);
  oor.castShadow = true; w.vuil = true;
}

// Rond plateau waar het bouwwerk op staat, of een groene bouwplaat voor vrij bouwen.
export const PLATEAUS = [
  { naam: 'Blauwgrijs', prijs: 0, kleur: '#6d8ba0', rand: '#ffc928' }, { naam: 'Rood', prijs: 60, kleur: '#c8493f', rand: '#ffffff' }, { naam: 'Gras', prijs: 80, kleur: '#4f9e4b', rand: '#8a5a33' },
  { naam: 'Water', prijs: 100, kleur: '#2f8fd6', rand: '#f3dc9b' }, { naam: 'Maan', prijs: 140, kleur: '#7f86a3', rand: '#3a3f6e' }, { naam: 'Goud', prijs: 400, kleur: '#d9a320', rand: '#fff1b0' },
];
export function ondergrond(w, straal, P = w.plateau || PLATEAUS[0]) {
  w.schaal(straal ? Math.max(1, straal / 17) : 1);
  if (w.onder) w.scene.remove(w.onder); const g = w.onder = new THREE.Group(); w.scene.add(g); w.vuil = true;
  if (straal) {
    g.scale.y = w.f;
    const a = new THREE.Mesh(new THREE.CylinderGeometry(straal, straal + 0.5, 0.42, 72), [mat(P.rand, 0.4), mat(P.kleur, 0.55), mat('#888')]); a.position.y = -0.215; a.receiveShadow = a.castShadow = true; g.add(a);
    const r = new THREE.Mesh(new THREE.TorusGeometry(straal - 0.9, 0.07, 6, 90).rotateX(Math.PI / 2), mat(P.rand, 0.4)); g.add(r); return;
  }
  const t = doek(64, 64, x => { x.fillStyle = '#2f9a3d'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#227a2e'; x.beginPath(); x.arc(34, 35, 19, 0, 7); x.fill(); x.fillStyle = '#3fae4b'; x.beginPath(); x.arc(32, 32, 19, 0, 7); x.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(HALF * 2, HALF * 2);
  const zij = mat('#35933b'), p = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, 0.42, HALF * 2), [zij, zij, mat('#fff', 0.5, { map: t }), zij, zij, zij]); p.position.y = -0.21; p.receiveShadow = true; g.add(p);
}

// Doos van de set, met een echte foto van het bouwwerk op de voorkant.
export function doos3d(foto, naam, onder, kleur, donker, klaar, echteFoto) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const teken = im => {
    const x = c.getContext('2d'), q = x.createRadialGradient(320, 260, 40, 320, 250, 420); q.addColorStop(0, '#fff8'); q.addColorStop(0, kleur); q.addColorStop(0.5, kleur); q.addColorStop(1, donker); x.fillStyle = q; x.fillRect(0, 0, 640, 480);
    if (im) { if (im.echt) { x.fillStyle = '#fff'; x.fillRect(0, 92, 640, 388); const f = Math.max(620 / im.width, 380 / im.height), g = Math.min(620 / im.width, 380 / im.height), z = Math.min(f, g * 1.35), w = im.width * z, h = im.height * z; x.save(); x.beginPath(); x.rect(0, 100, 640, 380); x.clip(); x.drawImage(im, 330 - w / 2, 288 - h / 2, w, h); x.restore(); } else x.drawImage(im, 120, 84, 484, 396); } x.fillStyle = donker; x.fillRect(0, 0, 640, 92); x.fillStyle = '#ffc928'; x.fillRect(0, 92, 640, 9);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; let s = 54; do { x.font = `${s}px "Lilita One",sans-serif`; s -= 2; } while (x.measureText(naam).width > 590 && s > 18); x.fillText(naam, 24, 48);
    x.fillStyle = '#ffc928'; x.beginPath(); x.roundRect(20, 376, 170, 82, 18); x.fill(); x.fillStyle = '#3a2410'; x.font = '34px "Lilita One",sans-serif'; x.fillText(onder[0], 36, 402); x.font = '26px "Lilita One",sans-serif'; x.fillText(onder[1], 36, 436); t.needsUpdate = true;
  };
  teken(); const im = new Image(); im.onload = () => { teken(im); klaar?.(); }; if (!echteFoto) im.src = foto();
  if (echteFoto) { const e = new Image(); e.crossOrigin = 'anonymous'; e.echt = true; e.onload = () => { teken(e); klaar?.(); }; e.onerror = () => { im.src = foto(); }; e.src = echteFoto; }
  const z = mat(donker, 0.45), m = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 4.4), [z, z, mat(kleur, 0.45), z, new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), z]); m.castShadow = m.receiveShadow = true; return m;
}

// Glimmend plastic zakje met een nummer erop.
export function zakje3d(nr, kleur) {
  const g = new THREE.PlaneGeometry(6.4, 8, 26, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 3.2, v = p.getY(i) / 4, r = Math.abs(v) > 0.86; p.setZ(i, r ? 0.12 + (Math.floor((u + 1) * 13) % 2) * 0.09 : 1.25 * (1 - u ** 4) * (1 - (v / 0.88) ** 4) + 0.14 * Math.sin(u * 9 + v * 5) * (1 - u * u) + 0.1 * Math.sin(v * 13 - u * 6)); }
  g.computeVertexNormals(); const m = new THREE.Group(), z = new THREE.Mesh(g, mat(kleur, 0.2, { metalness: 0.25, side: THREE.DoubleSide })); z.castShadow = true; m.add(z);
  const t = doek(128, 128, x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.fillStyle = '#3a2410'; x.font = '88px "Lilita One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nr, 64, 70); });
  const l = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); l.position.z = 1.62; m.add(l); m.rotation.order = 'YXZ'; return m;
}

// Spulletjes uit de winkel. Elk stuk staat op een vaste plek in de kamer.
const bolr = (r, n = 24) => new THREE.SphereGeometry(r, n, 16), cilr = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), blok = (a, b, c) => new THREE.BoxGeometry(a, b, c);
export const SPULLEN = {
  beer: ['Knuffelbeer', 80, a => { const b = '#b07a45', l = '#e2b98a'; a(bolr(3.4), b, 14, 3, -30); a(bolr(2.2), l, 14, 2.8, -27.9); a(bolr(2.6), b, 14, 8.2, -29.6); a(bolr(1.2), l, 14, 7.7, -27.5); a(bolr(0.35), '#2b1a10', 14, 8.1, -26.4); for (const s of [-1, 1]) { a(bolr(1), b, 14 + s * 2, 10.2, -30); a(bolr(0.32), '#2b1a10', 14 + s * 0.95, 8.9, -27.4); a(bolr(1.35), b, 14 + s * 3.3, 4.6, -28.6); a(bolr(1.5), b, 14 + s * 2, 0.9, -26.8); } }],
  globe: ['Wereldbol', 100, a => { a(cilr(2, 2.4, 0.8), '#7a4a22', -11, 0, -31); a(cilr(0.35, 0.35, 3), '#ffc928', -11, 1.6, -31); a(bolr(3.6), '#2f8fe0', -11, 6.4, -31); for (const [x, y, z, r] of [[-1.4, 7.8, -28.4, 1.5], [1.3, 5.6, -28.2, 1.3], [0.4, 9, -29.6, 1.1], [-2.4, 5, -29.1, 1]]) a(bolr(r), '#55b85a', -11 + x, y, z); }],
  lava: ['Lavalamp', 120, a => { a(cilr(1.5, 2.3, 2.6), '#8d4be0', 2, 0.9, -31); a(cilr(1, 2, 6.6), '#ff7ad0', 2, 5.4, -31, { opacity: 0.45, transparent: true, emissive: '#ff4fb8', emissiveIntensity: 0.5 }); for (const [y, r] of [[3.6, 1.05], [5.4, 0.75], [7.2, 0.5]]) a(bolr(r), '#ffe04a', 2 + (y % 2 - 0.8) * 0.4, y, -31, { emissive: '#ffb000', emissiveIntensity: 0.9 }); a(cilr(0.6, 1.05, 1.6), '#8d4be0', 2, 9.4, -31); }],
  cactus: ['Cactus', 60, a => { a(cilr(1.9, 1.4, 2.6), '#e2603c', 7.5, 0.9, -31.5); a(new THREE.CapsuleGeometry(1.3, 4.4, 6, 14), '#3fa552', 7.5, 5, -31.5); for (const s of [-1, 1]) { a(new THREE.CapsuleGeometry(0.6, 1.2, 5, 10), '#3fa552', 7.5 + s * 2, 5.6 + s * 0.6, -31.5); a(blok(1.4, 0.9, 0.9), '#3fa552', 7.5 + s * 1.3, 4.8 + s * 0.6, -31.5); } a(bolr(0.7), '#ff7ab8', 7.5, 8.8, -31.5); }],
  vis: ['Vissenkom', 180, a => { a(bolr(4.2, 32), '#bfe9ff', 41, 3.4, -6, { opacity: 0.4, transparent: true, roughness: 0.05 }); a(cilr(3.3, 2.7, 1.2), '#f0cf86', 41, 0.5, -6); for (const [x, y, z, k] of [[-0.9, 3.6, 0.6, '#ff7a1f'], [1.2, 2.5, -0.5, '#ffb52e']]) { a(bolr(0.85), k, 41 + x, y, -6 + z); a(new THREE.ConeGeometry(0.7, 1.1, 4).rotateZ(-Math.PI / 2), k, 39.9 + x, y, -6 + z); a(bolr(0.16), '#111', 41.6 + x, y + 0.2, -5.4 + z); } a(new THREE.ConeGeometry(0.5, 3, 6), '#3fa552', 40, 2.4, -7.6); }],
  trein: ['Houten trein', 150, a => { for (let i = 0; i < 3; i++) { const x = 33 - i * 5.6, k = ['#ff5a4d', '#2f8ff0', '#ffc928'][i]; a(blok(4.8, 1, 3), '#c98a52', x, 0.7, 4); for (const dx of [-1.5, 1.5]) for (const dz of [-1.6, 1.6]) a(cilr(0.85, 0.85, 0.5).rotateX(Math.PI / 2), '#5b3517', x + dx, 0.3, 4 + dz); if (i) a(blok(4, 1.8, 2.6), k, x, 2.1, 4); else { a(cilr(1.2, 1.2, 3.2).rotateZ(Math.PI / 2), k, x + 0.6, 2.4, 4); a(blok(1.6, 3.2, 2.8), '#2f8ff0', x - 1.5, 2.8, 4); a(cilr(0.45, 0.35, 1.4), '#3a2410', x + 1.5, 4, 4); } } }],
  slinger: ['Vlaggetjes', 90, a => { const k = ['#ff5a4d', '#ffc928', '#2f8ff0', '#44c767', '#a05be0']; for (let i = 0; i < 15; i++) { const x = -26 + i * 3.7, t = (x + 0.1) / 26; const s = new THREE.Shape(); s.moveTo(-1.6, 0); s.lineTo(1.6, 0); s.lineTo(0, -3.4); a(new THREE.ShapeGeometry(s), k[i % 5], x, 43 + t * t * 6, -35.6, { side: THREE.DoubleSide }); a(blok(3.9, 0.18, 0.1), '#fff', x, 43 + t * t * 6, -35.7); } }],
  poster: ['Raketposter', 70, a => { a(blok(13, 17, 0.3), '#fff', 7, 26, -36.2); a(blok(12, 16, 0.1), '#1b2360', 7, 26, -36); a(cilr(1.3, 1.6, 6), '#e8edf2', 7, 26, -35.8); a(new THREE.ConeGeometry(1.3, 2.6, 20), '#ff5a4d', 7, 30.3, -35.8); a(new THREE.ConeGeometry(1.2, 3, 12).rotateX(Math.PI), '#ffc928', 7, 21.4, -35.8); for (const s of [-1, 1]) a(blok(1.2, 2.4, 0.3), '#ff5a4d', 7 + s * 1.9, 23.8, -35.8); for (const [x, y] of [[3, 31], [11, 29], [4, 21], [11, 22], [9.6, 32.4]]) a(bolr(0.22, 8), '#fff', x, y, -35.8); }],
  klok: ['Wandklok', 110, a => { a(cilr(5, 5, 0.9, 40).rotateX(Math.PI / 2), '#ff5a4d', -9, 27, -36); a(cilr(4.2, 4.2, 0.3, 40).rotateX(Math.PI / 2), '#fff', -9, 27, -35.4); for (let i = 0; i < 12; i++) a(blok(0.3, 0.8, 0.1), '#3a2410', -9 + Math.sin(i / 6 * Math.PI) * 3.5, 27 + Math.cos(i / 6 * Math.PI) * 3.5, -35.2, { rz: -i / 6 * Math.PI }); a(blok(0.45, 2.4, 0.15), '#3a2410', -8.4, 27.9, -35.1, { rz: -0.6 }); a(blok(0.3, 3.3, 0.15), '#3a2410', -10.3, 27.7, -35.1, { rz: 1.1 }); }],
  beker: ['Gouden beker', 500, a => { const g = { metalness: 0.75, roughness: 0.22 }; a(blok(4, 1.6, 4), '#3a2410', -17.5, 0.4, -31); a(cilr(0.5, 1.1, 2.6), '#ffcf3a', -17.5, 2.4, -31, g); a(cilr(2.7, 1, 4.6), '#ffcf3a', -17.5, 5.8, -31, g); for (const s of [-1, 1]) a(new THREE.TorusGeometry(1.3, 0.28, 8, 20), '#ffcf3a', -17.5 + s * 2.6, 6.2, -31, g); }],
};
export function spulletjes(w, lijst) {
  if (w.spul) w.spul.removeFromParent(); const g = w.spul = new THREE.Group(); w.kamer.add(g);
  for (const n of lijst) SPULLEN[n]?.[2]((geo, kleur, x, y, z, { rz = 0, ...x2 } = {}) => { const m = new THREE.Mesh(geo, mat(kleur, 0.45, x2)); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = !x2.transparent; m.receiveShadow = true; g.add(m); });
  w.vuil = true;
}
