// Het fotobord: elke geplaatste steen onthult een stukje van de echte setfoto.
export class Bord {
  constructor(el) { this.el = el; this.c = el.querySelector('canvas'); this.x = this.c.getContext('2d'); this.wijzer = el.querySelector('i'); this.tekst = el.querySelector('p'); this.klaar = new Set(); this.N = 1; }
  // urls: van scherp naar klein; kleur(i): echte kleur van steen i, voor als de foto niet laadt.
  laad(N, urls, kleur, klaar = []) {
    this.N = Math.max(1, N); this.kleur = kleur; this.klaar = new Set(klaar); this.im = null; this.mis = !urls.length; this.geen = !urls.length; const beurt = this.beurt = {};
    const pak = i => { if (i >= urls.length) { this.mis = true; return this.teken(); } const im = new Image(); im.onload = () => { if (this.beurt === beurt) { this.im = im; this.maat(); } }; im.onerror = () => { if (this.beurt === beurt) pak(i + 1); }; im.src = urls[i]; };
    if (urls.length) pak(0); if (this.vak) this.maat();
  }
  // vak: [links, boven, breedte, hoogte] dat vrij is op het scherm.
  maat(vak = this.vak) {
    if (!vak) return; this.vak = vak; const [l, t, b, h] = vak, v = this.im ? this.im.width / this.im.height : 4 / 3, w = Math.max(60, Math.min(b, h * v)) - 20, hh = w / v, d = Math.min(devicePixelRatio || 1, 2);
    Object.assign(this.el.style, { left: l + (b - w - 20) / 2 + 'px', top: t + (h - hh - 20) / 2 + 'px' }); Object.assign(this.c.style, { width: w + 'px', height: hh + 'px' });
    this.c.width = Math.round(w * d); this.c.height = Math.round(hh * d); const R = Math.max(1, Math.min(this.N, Math.round(Math.sqrt(this.N / v)))); this.vakken = [];
    for (let r = 0; r < R; r++) { const a = Math.floor(r * this.N / R), n = Math.floor((r + 1) * this.N / R) - a, y1 = Math.round(this.c.height * (R - r) / R), y0 = Math.round(this.c.height * (R - r - 1) / R); for (let i = 0; i < n; i++) { const x0 = Math.round(this.c.width * i / n); this.vakken.push([x0, y0, Math.round(this.c.width * (i + 1) / n) - x0, y1 - y0]); } }
    // Van het midden naar buiten: zo zie je meteen iets van de set.
    const X = this.c.width / 2, Y = this.c.height / 2, ver = ([a, b, w, h]) => Math.hypot((a + w / 2 - X) / X, (b + h / 2 - Y) / Y); this.vakken = this.vakken.map(q => [q, ver(q)]).sort((a, b) => a[1] - b[1]).map(q => q[0]);
    this.teken();
  }
  teken(af = this.af) {
    this.af = af; if (!this.vakken) return; const { x, c } = this, vol = af || !this.klaar.size;
    this.tekst.hidden = !this.mis || this.bouwt || this.klaar.size > 0; this.tekst.textContent = this.geen ? 'Van deze set is geen foto bekend.' : 'De echte foto kan hier niet laden. Op twan2017.github.io/Brick-game/ wel.';
    if (this.im && vol && !this.bouwt || this.im && af) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(this.im, 0, 0, c.width, c.height); return; }
    x.fillStyle = '#b4c3cf'; x.fillRect(0, 0, c.width, c.height); if (this.im) { x.globalAlpha = 0.14; x.drawImage(this.im, 0, 0, c.width, c.height); x.globalAlpha = 1; }
    for (let i = 0; i < this.N; i++) if (this.klaar.has(i)) this.een(i); else {
      const [a, b, w, h] = this.vakken[i], m = Math.min(w, h); if (m < 5) continue; x.strokeStyle = '#6d829355'; x.lineWidth = 1; x.strokeRect(a + 0.5, b + 0.5, w - 1, h - 1);
      if (m > 9) { x.fillStyle = '#6d829333'; x.beginPath(); x.arc(a + w / 2, b + h / 2 + m * 0.05, m * 0.3, 0, 7); x.fill(); x.fillStyle = '#ffffff40'; x.beginPath(); x.arc(a + w / 2, b + h / 2 - m * 0.02, m * 0.28, 0, 7); x.fill(); }
    }
  }
  een(i) {
    const { x, c, im } = this, [a, b, w, h] = this.vakken[i], m = Math.min(w, h);
    if (im) { x.fillStyle = '#fff'; x.fillRect(a, b, w, h); x.drawImage(im, a / c.width * im.width, b / c.height * im.height, w / c.width * im.width, h / c.height * im.height, a, b, w, h); }
    else { x.fillStyle = this.kleur(i); x.fillRect(a, b, w, h); if (m > 9) { x.fillStyle = '#ffffff38'; x.beginPath(); x.arc(a + w / 2, b + h / 2, m * 0.28, 0, 7); x.fill(); } }
    if (m > 6) { x.fillStyle = '#ffffff66'; x.fillRect(a, b, w, 1); x.fillRect(a, b, 1, h); x.fillStyle = '#1b2a3840'; x.fillRect(a, b + h - 1, w, 1); x.fillRect(a + w - 1, b, 1, h); }
  }
  zet(i) { this.klaar.add(i); this.een(i); }
  weg(i) { this.klaar.delete(i); this.teken(); }
  cel(i) { const r = this.c.getBoundingClientRect(), f = r.width / this.c.width, [a, b, w, h] = this.vakken[i]; return { x: r.left + (a + w / 2) * f, y: r.top + (b + h / 2) * f, r: Math.max(w, h) * f / 2 }; }
  raak(x, y) { const r = this.c.getBoundingClientRect(); return x > r.left - 20 && x < r.right + 20 && y > r.top - 20 && y < r.bottom + 20; }
  doel(i) { const w = this.wijzer; w.hidden = i === undefined || i === null; if (w.hidden || !this.vakken) return; const p = this.cel(i), r = this.el.getBoundingClientRect(), m = Math.max(p.r * 2, 16); Object.assign(w.style, { width: m + 'px', height: m + 'px', left: p.x - r.left - m / 2 - 5 + 'px', top: p.y - r.top - m / 2 - 5 + 'px' }); }
}
