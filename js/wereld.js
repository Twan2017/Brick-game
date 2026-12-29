// De 3D-bouwtafel: tekenen, neerzetten, weghalen en aanwijzen.
import * as THREE from 'three';
import { OrbitControls } from 'orbit';
import { PH, maat, vakjes, model, popDelen, radDelen, POP } from './vormen.js?v=6';

export const HALF = 24; // de tafel is 48 x 48 noppen
const sleutel = (x, y, z) => x + 512 + (z + 512) * 1024 + y * 1048576;

// Bijna-witte stenen worden een tikje grijsblauw: anders vallen randen, noppen en schaduw weg.
const wit = k => { const h = k.getHSL({}); return h.l > 0.86 && h.s < 0.4 ? new THREE.Color('#ccd5de') : k; };
export class Wereld {
  constructor(doek, kleuren) {
    this.kleuren = kleuren.map(([n, rgb, t]) => ({ naam: n, kleur: wit(new THREE.Color('#' + rgb)), helder: !!t }));
    this.stenen = new Map(); this.vakken = new Map(); this.bakken = new Map(); this.modellen = new Map();
    this.volgende = 1; this.anim = []; this.vuil = true;
    const r = this.r = new THREE.WebGLRenderer({ canvas: doek, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 1, 0.5, 600);
    this.ctl = new OrbitControls(this.cam, doek);
    Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.06, minPolarAngle: 0.25, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15, minDistance: 8, maxDistance: 75, enablePan: false });
    r.shadowMap.autoUpdate = false; // schaduw alleen opnieuw als er iets verplaatst
    this.ctl.addEventListener('change', () => { this.vuil ||= 'cam'; });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.92;
    this.scene.environment = this.omgeving(r); this.scene.environmentIntensity = 0.55;
    this.licht(this.scene, true);
    this.spook = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.62, roughness: 0.4 }));
    this.spook.visible = false; this.scene.add(this.spook);
    this.doel = new THREE.Group(); this.doel.visible = false; this.scene.add(this.doel);
    const lus = t => { requestAnimationFrame(lus); this.beeld(t); };
    requestAnimationFrame(lus);
  }
  // Zachte studiolampen die in het plastic spiegelen.
  omgeving(r) {
    const s = new THREE.Scene(), lamp = (x, y, z, w, h, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(f, f, f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color(0xb9cad6); lamp(0, 10, 0, 9, 9, 5); lamp(10, 5, 6, 5, 8, 4); lamp(-10, 4, 5, 4, 8, 2.5); lamp(0, -8, 0, 30, 30, 0.35);
    const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
  }
  licht(s, schaduw) {
    s.add(new THREE.HemisphereLight(0xffffff, 0xa8b8b0, 1.1));
    const z = new THREE.DirectionalLight(0xfff4e0, 2.2); z.position.set(24, 46, 30); s.add(z);
    if (schaduw) {
      z.castShadow = true; z.shadow.mapSize.set(2048, 2048); z.shadow.bias = -0.0006; z.shadow.normalBias = 0.03;
      Object.assign(z.shadow.camera, { left: -56, right: 48, top: 50, bottom: -36, near: 1, far: 150 });
    }
  }
  // Richt de camera zo dat een bol met straal r precies in het vrije deel van het scherm past.
  kijk(cx, cy, cz, r, rand = this.rand || { l: 0, r: 0, t: 0, b: 0 }, hoek = [0.42, 0.42]) {
    this.rand = rand; const { w, h } = this, vw = w - rand.l - rand.r, vh = h - rand.t - rand.b;
    this.cam.setViewOffset(w, h, (rand.r - rand.l) / 2, (rand.b - rand.t) / 2, w, h);
    const a = Math.min(Math.max(72 * (this.f || 1), r * 4.4), r / (Math.tan(this.cam.fov * Math.PI / 360) * Math.min(vw, vh) / h));
    this.ctl.maxDistance = Math.max(75 * (this.f || 1), a * 1.05); this.ctl.target.set(cx, cy, cz); this.cam.position.set(cx + Math.sin(hoek[0]) * Math.cos(hoek[1]) * a, cy + Math.sin(hoek[1]) * a, cz + Math.cos(hoek[0]) * Math.cos(hoek[1]) * a); this.ctl.update(); this.vuil = true;
  }
  omvang(l = [...this.stenen.values()]) {
    if (!l.length) return null; let x = 0, y = 0;
    for (const s of l) { const [w, d, h] = maat(s.v, s.r); x = Math.max(x, Math.hypot(Math.max(Math.abs(s.x), Math.abs(s.x + w)), Math.max(Math.abs(s.z), Math.abs(s.z + d)))); y = Math.max(y, (s.y + h) * PH); }
    return { straal: x, hoog: y };
  }
  // Grote bouwwerken: de kamer groeit mee, zodat alles in verhouding blijft.
  schaal(f) {
    this.f = f; if (this.kamer) this.kamer.scale.setScalar(f); this.cam.near = 0.5 * f; this.cam.far = 600 * f; this.cam.updateProjectionMatrix(); this.ctl.maxDistance = 75 * f; this.ctl.minDistance = Math.min(8 * f, 14);
    const z = this.scene.children.find(l => l.isDirectionalLight), c = z.shadow.camera; z.position.set(24 * f, 46 * f, 30 * f); Object.assign(c, { left: -56 * f, right: 48 * f, top: 50 * f, bottom: -36 * f, near: f, far: 150 * f }); c.updateProjectionMatrix(); z.shadow.normalBias = 0.03 * f; this.vuil = true;
  }
  beweeg(ms, stap, klaar) { this.acties ??= []; this.acties.push({ t0: performance.now(), ms, stap, klaar }); }
  pasMaat(w, h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.clearViewOffset(); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.vuil = true; }

  geo(v) { const k = v.join() + (this.grof ? '#' : ''); if (!this.modellen.has(k)) this.modellen.set(k, model(v, this.grof)); return this.modellen.get(k); }
  delen(v, kl) {
    if (v[0] === 'ld') return this.echt.get(v[4]).delen.map(([vast, g], i) => { const k = this.kleuren[vast < 0 ? kl : vast]; return ['ld' + v[4] + '.' + i, () => g, k.kleur, k.helder]; });
    if (v[0] === 'rad') {
      const n = v.join(); this.raden ??= {}; const g = this.raden[n] ??= radDelen(v);
      return g.map((q, i) => [n + i, () => q, new THREE.Color(i ? 0xd9dee2 : 0x23262b), false]);
    }
    if (v[0] !== 'pop') return [[v.join(), () => this.geo(v), this.kleuren[kl].kleur, this.kleuren[kl].helder]];
    this.pop ??= popDelen();
    return this.pop.map((g, i) => ['pop' + i, () => g, i < 3 ? this.kleuren[kl[i]].kleur : new THREE.Color(0x1c1c1c), false]);
  }
  plek(m, s, dy = 0) {
    if (s.m) { m.copy(s.m); m.elements[13] += dy; return m; }
    const [w, d] = maat(s.v, s.r);
    return m.makeRotationY(s.r * Math.PI / 2).setPosition(s.x + w / 2, s.y * PH + dy, s.z + d / 2);
  }
  // Eén bak per vorm houdt grote bouwsels snel.
  inBak(id, naam, geo, kleur, helder) {
    const bk = naam + (helder ? '~' : ''); let b = this.bakken.get(bk);
    if (!b || b.n === b.max) {
      const max = b ? b.max * 2 : 16;
      const mat = b ? b.mesh.material : new THREE.MeshStandardMaterial({ side: naam.startsWith('ld') ? THREE.DoubleSide : THREE.FrontSide, roughness: 0.22, transparent: helder, opacity: helder ? 0.62 : 1 });
      const mesh = new THREE.InstancedMesh(b ? b.mesh.geometry : geo(), mat, max);
      mesh.castShadow = !helder; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0;
      mesh.setColorAt(0, kleur);
      const nieuw = { mesh, n: 0, max, ids: [] };
      if (b) {
        mesh.instanceMatrix.array.set(b.mesh.instanceMatrix.array); mesh.instanceColor.array.set(b.mesh.instanceColor.array);
        nieuw.n = b.n; nieuw.ids = b.ids; this.scene.remove(b.mesh); b.mesh.dispose();
      }
      this.scene.add(mesh); this.bakken.set(bk, b = nieuw);
    }
    b.ids[b.n] = id; b.mesh.setColorAt(b.n, kleur); b.mesh.instanceColor.needsUpdate = true; b.mesh.count = ++b.n;
    return bk;
  }
  zetMatrix(s, dy) {
    const m = this.plek(new THREE.Matrix4(), s, dy);
    for (const bk of s.bakken) { const b = this.bakken.get(bk); b.mesh.setMatrixAt(b.ids[b.n - 1] === s.id ? b.n - 1 : b.ids.lastIndexOf(s.id), m); b.mesh.instanceMatrix.needsUpdate = true; }
    this.vuil = true;
  }
  zet(s, val = true) {
    s = { ...s, id: s.id ?? this.volgende++ }; this.volgende = Math.max(this.volgende, s.id + 1);
    s.bakken = this.delen(s.v, s.k).map(([n, g, k, h]) => this.inBak(s.id, n, g, k, h));
    this.stenen.set(s.id, s);
    if (!this.grof && !s.m) for (const [x, y, z] of vakjes(s.v, s.r)) this.vakken.set(sleutel(s.x + x, s.y + y, s.z + z), s.id);
    if (val && !matchMedia('(prefers-reduced-motion:reduce)').matches) { this.anim.push({ s, t0: performance.now() }); this.zetMatrix(s, 1.6); } else this.zetMatrix(s, 0);
    return s;
  }
  haal(id) {
    const s = this.stenen.get(id); if (!s) return null;
    this.anim = this.anim.filter(a => a.s !== s);
    for (const bk of s.bakken) {
      const b = this.bakken.get(bk), i = b.ids.indexOf(id), l = b.n - 1, m = new THREE.Matrix4(), c = new THREE.Color();
      if (i !== l) { b.mesh.getMatrixAt(l, m); b.mesh.setMatrixAt(i, m); b.mesh.getColorAt(l, c); b.mesh.setColorAt(i, c); b.ids[i] = b.ids[l]; }
      b.ids.length = b.n = b.mesh.count = l; b.mesh.instanceMatrix.needsUpdate = b.mesh.instanceColor.needsUpdate = true;
    }
    if (!this.grof && !s.m) for (const [x, y, z] of vakjes(s.v, s.r)) this.vakken.delete(sleutel(s.x + x, s.y + y, s.z + z));
    this.stenen.delete(id); this.vuil = true; return s;
  }
  leeg() {
    for (const b of this.bakken.values()) { this.scene.remove(b.mesh); b.mesh.dispose(); }
    this.bakken.clear(); this.stenen.clear(); this.vakken.clear(); this.anim = []; this.vuil = true;
  }
  vrij(v, r, x, y, z) {
    const [w, d] = maat(v, r);
    if (x < -HALF || z < -HALF || x + w > HALF || z + d > HALF || y < 0) return false;
    return vakjes(v, r).every(([a, b, c]) => !this.vakken.has(sleutel(x + a, y + b, z + c)));
  }
  vastgeklikt(v, r, x, y, z) {
    if (y === 0) return true;
    return vakjes(v, r).some(([a, b, c]) => this.vakken.has(sleutel(x + a, y + b - 1, z + c)) || this.vakken.has(sleutel(x + a, y + b + 1, z + c)));
  }
  // Loopt langs de kijkstraal door het raster: het eerste gevulde vakje telt.
  wijs(px, py) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(px, py), this.cam);
    const o = ray.ray.origin.clone(), d = ray.ray.direction.clone(); o.y /= PH; d.y /= PH;
    const p = [o.x, o.y, o.z], q = [d.x, d.y, d.z], c = p.map(Math.floor), st = q.map(Math.sign);
    const tn = p.map((v, i) => (q[i] ? ((st[i] > 0 ? c[i] + 1 : c[i]) - v) / q[i] : Infinity)), dt = q.map(v => Math.abs(1 / v));
    let as = 1, t = 0;
    for (let n = 0; n < 1500; n++) {
      if (c[1] < 0) {
        const punt = [p[0] + q[0] * t, 0, p[2] + q[2] * t];
        return Math.abs(punt[0]) <= HALF && Math.abs(punt[2]) <= HALF ? { id: 0, punt, y: 0, as: 1, st } : null;
      }
      const id = this.vakken.get(sleutel(...c));
      if (id && c.every((v, i) => i === 1 || Math.abs(v) <= HALF)) {
        const punt = p.map((v, i) => v + q[i] * t);
        return { id, punt, y: as === 1 && st[1] < 0 ? c[1] + 1 : c[1], as, st };
      }
      as = tn[0] < tn[1] ? (tn[0] < tn[2] ? 0 : 2) : (tn[1] < tn[2] ? 1 : 2);
      t = tn[as]; tn[as] += dt[as]; c[as] += st[as];
    }
    return null;
  }
  // Zoekt de plek waar een steen terechtkomt als je hier klikt.
  zoekPlek(tref, v, r) {
    const [w, d] = maat(v, r);
    let x = Math.round(tref.punt[0] - w / 2), z = Math.round(tref.punt[2] - d / 2);
    if (tref.as === 0) x = tref.st[0] > 0 ? Math.round(tref.punt[0]) - w : Math.round(tref.punt[0]);
    if (tref.as === 2) z = tref.st[2] > 0 ? Math.round(tref.punt[2]) - d : Math.round(tref.punt[2]);
    x = Math.max(-HALF, Math.min(HALF - w, x)); z = Math.max(-HALF, Math.min(HALF - d, z));
    let y = tref.y;
    while (y > 0 && this.vrij(v, r, x, y, z) && !this.vastgeklikt(v, r, x, y, z)) y--;
    for (let i = 0; i < 400; i++, y++) if (this.vrij(v, r, x, y, z) && this.vastgeklikt(v, r, x, y, z)) return { x, y, z, goed: true };
    return { x, y: tref.y, z, goed: false };
  }
  toonSpook(v, k, r, plek) {
    if (!plek) { if (this.spook.visible) { this.spook.visible = false; this.vuil = true; } return; }
    this.spook.geometry = v[0] === 'rad' ? radDelen(v)[0] : v[0] === 'pop' ? (this.pop ??= popDelen())[1] : this.geo(v);
    this.spook.material.color.copy(plek.goed ? this.kleuren[Array.isArray(k) ? k[1] : k].kleur : new THREE.Color(0xe02020));
    this.plek(this.spook.matrix, { v, r, ...plek }); this.spook.matrixAutoUpdate = false; this.spook.visible = true; this.vuil = true;
  }
  // Groen oplichtend vak op de plek waar de volgende steen hoort.
  toonDoel(lijst) {
    this.doel.clear(); this.doelen = lijst || []; this.doel.visible = this.doelen.length > 0; this.vuil = true;
    this.dm ??= [new THREE.MeshBasicMaterial({ color: 0x1fe05c, transparent: true, opacity: 0.5, depthTest: false, toneMapped: false }), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, toneMapped: false })];
    for (const s of this.doelen) {
      const [w, d, h] = maat(s.v, s.r), b = new THREE.BoxGeometry(w + 0.06, h * PH + 0.04, d + 0.06), g = new THREE.Group();
      g.add(new THREE.Mesh(b, this.dm[0]), new THREE.LineSegments(new THREE.EdgesGeometry(b), this.dm[1])); g.children.forEach(m => { m.renderOrder = 5; });
      g.position.set(s.x + w / 2, (s.y + h / 2) * PH, s.z + d / 2); this.doel.add(g);
    }
  }
  // Plek van een doel op het scherm, met zijn grootte in pixels.
  opScherm(s) {
    const [w, d, h] = maat(s.v, s.r), r = this.r.domElement.getBoundingClientRect(), p = new THREE.Vector3(s.x + w / 2, (s.y + h / 2) * PH, s.z + d / 2);
    const rand = p.clone().add(new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion).multiplyScalar(Math.max(w, d) / 2)); p.project(this.cam); rand.project(this.cam);
    return { x: (p.x + 1) / 2 * r.width + r.left, y: (1 - p.y) / 2 * r.height + r.top, r: Math.abs(rand.x - p.x) * r.width / 2 };
  }
  beeld(t) {
    this.ctl.update();
    if (this.draai) { this.cam.position.sub(this.ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.draai).add(this.ctl.target); this.vuil ||= 'cam'; }
    if (this.anim.length) {
      const nu = performance.now(), klaar = [];
      for (const a of this.anim) { const f = Math.min(1, (nu - a.t0) / 130); this.zetMatrix(a.s, 1.6 * (1 - f * f)); if (f === 1) klaar.push(a); }
      this.anim = this.anim.filter(a => !klaar.includes(a));
    }
    if (this.acties?.length) {
      const nu = performance.now(), l = this.acties; this.acties = []; this.vuil = true;
      for (const a of l) { const f = Math.min(1, (nu - a.t0) / a.ms); a.stap(f); f < 1 ? this.acties.push(a) : a.klaar?.(); }
    }
    if (this.doel.visible) { this.dm[0].opacity = 0.55 + 0.25 * Math.sin(t / 250); this.vuil ||= 'cam'; }
    if (this.vuil && this.r.domElement.style.visibility !== 'hidden') { if (this.vuil !== 'cam') this.r.shadowMap.needsUpdate = true; this.vuil = false; this.r.render(this.scene, this.cam); }
  }
  // Echte 3D-foto van een steen of een heel bouwwerk, met doorzichtige achtergrond.
  foto(stenen, w, h) {
    const grof = this.grof; this.grof = false; try { return this.maakFoto(stenen, w, h); } finally { this.grof = grof; }
  }
  // Foto van losse 3D-spullen, zoals in de winkel.
  fotoVan(vul, w, h) { return this.foto(vul, w, h); }
  maakFoto(stenen, w, h) {
    if (!this.pr) {
      const r = this.pr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.98;
      this.ps = new THREE.Scene(); this.ps.environment = this.omgeving(r); this.ps.environmentIntensity = 0.7; this.licht(this.ps);
      this.pz = this.ps.children.find(l => l.isDirectionalLight); this.pz.castShadow = true; this.pz.shadow.mapSize.set(1024, 1024); this.pz.shadow.normalBias = 0.03; this.ps.add(this.pz.target);
      this.pc = new THREE.PerspectiveCamera(24, 1, 1, 900); this.pg = new THREE.Group(); this.pm = {};
      const vl = this.pv = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 })); vl.receiveShadow = true; this.ps.add(this.pg, vl);
    }
    if (this.fw !== w || this.fh !== h) { this.pr.setSize(w, h); this.fw = w; this.fh = h; }
    this.pg.clear();
    if (typeof stenen === 'function') stenen(this.pg); else for (const s of stenen) for (const [, g, kl, hd] of this.delen(s.v, s.k)) {
      const mk = kl.getHex() + '/' + hd + !!s.m, m = new THREE.Mesh(g(), this.pm[mk] ??= new THREE.MeshStandardMaterial({ color: kl, side: s.m ? THREE.DoubleSide : THREE.FrontSide, roughness: 0.24, transparent: hd, opacity: hd ? 0.68 : 1 }));
      this.plek(m.matrix, s); m.matrixAutoUpdate = false; m.castShadow = !hd; m.receiveShadow = true; this.pg.add(m);
    }
    this.pg.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(this.pg), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2;
    this.pz.position.copy(c).add(new THREE.Vector3(0.5, 1.1, 0.75).multiplyScalar(R * 2.4 + 2)); this.pz.target.position.copy(c); Object.assign(this.pz.shadow.camera, { left: -R * 1.3, right: R * 1.3, top: R * 1.3, bottom: -R * 1.3, near: 0.1, far: R * 7 + 10 }); this.pz.shadow.camera.updateProjectionMatrix();
    this.pc.aspect = w / h; const richt = new THREE.Vector3(0.72, 0.6, 1).normalize(); this.pc.position.copy(c).addScaledVector(richt, R * 6); this.pc.lookAt(c); this.pc.updateMatrixWorld(true);
    // Zoom in tot het precies past.
    const inv = this.pc.matrixWorldInverse; let t = 0; for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(inv); t = Math.max(t, Math.abs(p.y / p.z), Math.abs(p.x / p.z) / this.pc.aspect); }
    this.pc.fov = 2 * Math.atan(t * 1.04) * 180 / Math.PI; this.pc.updateProjectionMatrix();
    this.pr.render(this.ps, this.pc); return this.pr.domElement.toDataURL('image/webp', 0.9);
  }
}
export { POP };
