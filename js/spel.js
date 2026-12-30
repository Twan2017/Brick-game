// Brick-game: schermen, spelverloop, munten en opslaan.
import { Wereld, POP } from './wereld.js?v=8';
import { naam, GROEPEN } from './vormen.js?v=8';
import { maakNa } from './namaak.js?v=8';
import * as offline from './offline.js?v=8';
import { Bord } from './bord.js?v=8';
import { KAMERS, kamer, ondergrond, doos3d, zakje3d, PLATEAUS, SPULLEN, spulletjes } from './decor.js?v=8';
import { laadEcht, vergeet, uitpak } from './echt.js?v=8';
import { zakjes } from './zakjes.js?v=8';
import { onderdelen, deel, deelFoto, staal, gelukt, mislukt } from './onderdelen.js?v=8';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const getal = n => n.toLocaleString('nl-NL');
const rust = matchMedia('(prefers-reduced-motion:reduce)').matches;
// Alles van de speler staat in deze browser. Rijen steennummers worden kort opgeschreven: [0,1,2,3,7] wordt "0-3,7".
const KAST = 'bouwdoos:', kort = l => { const u = []; for (let i = 0; i < l.length;) { let j = i; while (l[j + 1] === l[j] + 1) j++; u.push(j > i ? l[i] + '-' + l[j] : l[i]); i = j + 1; } return u.join(); };
const lang = s => { const u = []; for (const d of s ? s.split(',') : []) { const [a, b = a] = d.split('-').map(Number); for (let i = a; i <= b; i++) u.push(i); } return u; };
let volGemeld = false, vastGevraagd = false;
const bewaar = {
  lees(k) { try { const v = JSON.parse(localStorage.getItem(KAST + k)); if (typeof v?.klaar === 'string') v.klaar = lang(v.klaar); return v; } catch { return null; } },
  zet(k, v) {
    try { if (v === null) return localStorage.removeItem(KAST + k); localStorage.setItem(KAST + k, JSON.stringify(v.wijze === 'opdracht' ? { ...v, klaar: kort(v.klaar) } : v)); } catch (e) { console.warn(e); if (!volGemeld) { volGemeld = true; setTimeout(() => meld('Let op: je browser kan je voortgang niet bewaren. De opslag is vol of staat uit.', 6000), 800); } }
  },
  // Vraagt de browser om de verzameling niet op te ruimen als er weinig ruimte is.
  async vast() { if (vastGevraagd) return; vastGevraagd = true; try { if (!(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* kan niet in deze browser */ } },
};
const haalOp = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); };

let meta, sets, op, W, lijst = [], getoond = 0, keuze = [], puzzels = [], namaak = [], bak = 'echt', elders = 'na', scherm = 'thuis';
let nu = null; // de set op het bureau: { num, set, soort, modellen, pal, stappen, ... }
let st = null; // alleen gevuld tijdens het bouwen
const buit = Object.assign({ munt: 0, xp: 0, kamer: 0, los: [0], spul: [], uit: [], plateau: 0, plos: [0], klik: 0, klos: [0], magneet: 1 }, bewaar.lees('buit'));

// ---------- Iconen ----------
const ICO = {
  terug: '<path d="M15 4 6 12l9 8v-5h4V9h-4z"/>', huis: '<path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/>', tandwiel: '<path fill-rule="evenodd" d="m10 2-.6 2.7-1.8.8L5.200 4 3 6.200 4.500 8.600l-.8 1.800L1 11v3l2.700.6.8 1.800L3 18.800 5.200 21l2.400-1.500 1.800.8L10 23h4l.6-2.700 1.800-.8 2.400 1.500 2.200-2.200-1.500-2.400.8-1.800L23 14v-3l-2.700-.6-.8-1.800L21 6.200 18.800 4l-2.400 1.500-1.800-.8L14 2zm2 7a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7z"/>',
  links: '<path d="M16 3 6 12l10 9z"/>', rechts: '<path d="m8 3 10 9-10 9z"/>', tip: '<path d="M12 2a7 7 0 0 0-4 12.700V18h8v-3.300A7 7 0 0 0 12 2zM9 19.500h6V22H9z"/>', undo: '<path d="M9 4 2 10l7 6v-4h5a3 3 0 0 1 0 6h-4v3h4a6 6 0 0 0 0-13H9z"/>', magneet: '<path d="M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zM4 7h5M15 7h5"/>', noot: '<path d="M9 4v11.500A3.500 3.500 0 1 0 11.500 19V8L19 6v7.500A3.500 3.500 0 1 0 21.500 17V2z"/>', snel: '<path d="M3 5v14l9-7zM12 5v14l9-7z"/>', stop: '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>',
};
const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
const TAB = {
  verz: '<svg viewBox="0 0 44 40"><path fill="#ffc928" d="M12 5h20v9c0 8-4 13-10 13S12 22 12 14z"/><path fill="none" d="M12 8H5c0 7 3 10 8 11M32 8h7c0 7-3 10-8 11"/><path fill="#ff8213" d="M19 27h6v5h-6zM14 32h16v5H14z"/></svg>',
  thuis: '<svg viewBox="0 0 44 40"><path fill="#ff5a4d" d="m22 13 17 7-17 8-17-8z"/><path fill="#d8332a" d="M5 20v9l17 8v-9z"/><path fill="#b8241c" d="M39 20v9l-17 8v-9z"/><path fill="#ff7b70" d="M10 13v5c0 3 9 3 9 0v-5M25 13v5c0 3 9 3 9 0v-5M17.500 8v5c0 3 9 3 9 0V8"/><ellipse fill="#ffa49c" cx="14.500" cy="13" rx="4.500" ry="2.400"/><ellipse fill="#ffa49c" cx="29.500" cy="13" rx="4.500" ry="2.400"/><ellipse fill="#ffa49c" cx="22" cy="8" rx="4.500" ry="2.400"/></svg>',
  kast: '<svg viewBox="0 0 44 40"><path fill="#f2bd78" d="M4 3h36v34H4z"/><path fill="#7a4a22" d="M8 7h28v11H8zM8 22h28v11H8z"/><path fill="#5cc3ff" d="M10 9h7v9h-7z"/><path fill="#ff5a4d" d="M18 11h8v7h-8z"/><path fill="#6be04c" d="M27 8h6v10h-6z"/><path fill="#ffc928" d="M11 25h9v8h-9z"/><path fill="#c08bff" d="M22 23h6v10h-6z"/></svg>',
  kamer: '<svg viewBox="0 0 44 40"><path fill="#ff8213" d="M7 4h26v11H7z"/><path fill="none" d="M33 9h6v9H22v5"/><path fill="#5cc3ff" d="M19 23h6v14h-6z"/></svg>',
};
$('tabs').querySelectorAll('button').forEach(b => { b.firstChild.innerHTML = TAB[b.dataset.s]; });
$('meer').innerHTML = svg(ICO.tandwiel); $('vorige').innerHTML = svg(ICO.links); $('volgende').innerHTML = svg(ICO.rechts); $('links').innerHTML = svg(ICO.huis);
$('tip').firstChild.innerHTML = svg(ICO.tip); $('undo').firstChild.innerHTML = svg(ICO.undo); $('auto').firstChild.innerHTML = svg(ICO.snel); $('magneet').firstChild.innerHTML = svg(ICO.magneet);

// ---------- Kleuren ----------
const WOORD = { black: 'zwart', blue: 'blauw', green: 'groen', red: 'rood', brown: 'bruin', gray: 'grijs', yellow: 'geel', white: 'wit', orange: 'oranje', tan: 'beige', pink: 'roze', purple: 'paars', dark: 'donker', light: 'licht', bright: 'fel', medium: 'middel', sand: 'zand', reddish: 'rood', bluish: 'blauw', yellowish: 'geel', lime: 'limoen', olive: 'olijf', turquoise: 'turkoois', trans: 'doorzichtig', clear: 'helder', gold: 'goud', silver: 'zilver', pearl: 'parel', flat: 'mat', chrome: 'chroom', coral: 'koraal', nougat: 'noga', very: 'zeer', metallic: 'metaal' };
const kleurNaam = i => meta.kleuren[i][0].split(/[ -]/).map(w => WOORD[w.toLowerCase()] ?? w.toLowerCase()).join(' ').replace('blauw grijs', 'blauwgrijs').replace('rood bruin', 'roodbruin').replace(/^(donker|licht|fel|middel|zand) (?=\S+$)/, '$1');
const hex = i => '#' + meta.kleuren[i][1];
const tint = (h, f) => '#' + [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f).toString(16).padStart(2, '0'); }).join('');
const DOOS = ['#2a9df4', '#ff8a2b', '#f0475c', '#1fb594', '#9a63e0', '#4cb944', '#2f72dd', '#ef5fa0'];
const doosKleur = set => DOOS[set[3] % DOOS.length];
const kleurVan = n => Math.max(0, meta.kleuren.findIndex(k => k[0] === n));
const lid = (v, k) => (v[0] === 'ld' ? 'ld' + v[4] : v.join()) + '|' + k;
const zetStap = (s, val) => { W.zet(s, val); s.mee?.forEach(m => W.zet(m, val)); };

// ---------- Foto's, één per keer en alleen als ze in beeld zijn ----------
const fotos = new Map(), rij = [], stukFotos = new Map(); let bezig = false;

// 3D-plaatje van een echte set.
const modelFotos = new Map(), modelFoto = num => { if (!modelFotos.has(num)) modelFotos.set(num, W.foto(echtKlaar.get(num), 440, 360)); return modelFotos.get(num); };

// Echte setfoto's van Rebrickable. Waar foto's van andere sites geblokkeerd zijn, zie je het 3D-plaatje.
let fotoMis = 0, fotoGoed = false;
const fotoUrl = (set, m = 500) => (set?.[9] ? `https://cdn.rebrickable.com/media/thumbs/sets/${encodeURIComponent(set[0].toLowerCase())}/${set[9]}.jpg/${m}x${m}p.jpg` : '');
const fotoUrls = set => (set?.[9] && (fotoGoed || fotoMis < 4) ? [`https://cdn.rebrickable.com/media/sets/${encodeURIComponent(set[0].toLowerCase())}/${set[9]}.jpg`, fotoUrl(set)] : []);
const geenFoto = set => `<em>${set[9] ? 'Foto laadt hier niet' : 'Geen foto bekend'}</em>`;
const fotoTag = set => (set[9] && (fotoGoed || fotoMis < 4) ? `<img class="echtfoto" alt="" loading="lazy" data-n="${esc(set[0])}" src="${fotoUrl(set, 250)}">` : geenFoto(set));
document.addEventListener('load', e => { if (e.target.classList?.contains('echtfoto')) { fotoGoed = true; e.target.classList.add('er'); } }, true);
document.addEventListener('error', e => { const i = e.target; if (i.classList?.contains('echtfoto')) { fotoMis++; if (i.dataset.n) i.insertAdjacentHTML('afterend', geenFoto(op.get(i.dataset.n))); i.remove(); } else if (i.dataset?.d && !i.src.startsWith('data:')) { mislukt(); i.src = staal(+i.dataset.d, hex); } }, true);
document.addEventListener('load', e => { if (e.target.dataset?.d && !e.target.src.startsWith('data:')) gelukt(); }, true);
// Aantallen die op de doos staan, waar de database van Rebrickable iets anders telt.
const OFFICIEEL = { '10294-1': 9090, '10283-1': 2354, '10316-1': 6167, '21318-1': 3036, '75367-1': 5374, '76269-1': 5201 };
let echtIx = {}, lijkIx = {}; const echtKlaar = new Map();
const stukFoto = b => { if (b.d !== undefined) return deelFoto(b.d, hex); const k = lid(b.v, b.k); if (!stukFotos.has(k)) stukFotos.set(k, W.foto([{ v: b.v, k: b.k, r: 0, x: 0, y: 0, z: 0, m: b.m && b.m.clone().setPosition(0, 0, 0) }], 200, 170)); return stukFotos.get(k); };
const zetStukFoto = (im, s) => { if (s.d !== undefined) { im.dataset.d = s.d; const k = deel(s.d)[1]; im.classList.toggle('bleek', k >= 0 && /white|clear/i.test(meta.kleuren[k][0])); } else { delete im.dataset.d; im.classList.remove('bleek'); } im.src = stukFoto(s); };
function maakFotos() {
  const i = rij.shift(); if (!i) { bezig = false; return; } bezig = true;
  if (i.isConnected) { try { i.src = stukFoto(i.stuk); i.classList.add('er'); } catch (e) { console.error(e); } }
  setTimeout(maakFotos, 0);
}
const kijk = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { kijk.unobserve(e.target); rij.push(e.target); } if (!bezig) maakFotos(); }, { rootMargin: '250px' });
const volg = el => el.querySelectorAll('img[data-soort]:not(.er)').forEach(i => kijk.observe(i));
const plaat = b => { const i = document.createElement('img'); i.alt = ''; i.stuk = b; kijk.observe(i); return i; };

// ---------- Geluid ----------
let ac, stil = bewaar.lees('stil') || false;
function toon(fr, v, duur = 0.07, na = 0, soort = 'triangle') { if (stil) return; try { ac ??= new AudioContext(); const t = ac.currentTime + na, o = ac.createOscillator(), g = ac.createGain(); o.type = soort; o.frequency.value = fr; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + duur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + duur); } catch { /* geen geluid */ } }
const KLIKKEN = [['Klik', 0, f => { toon(1900 * f, 0.12, 0.05); toon(620 * f, 0.18, 0.07); }], ['Belletje', 50, f => { toon(1320 * f, 0.14, 0.35, 0, 'sine'); toon(2640 * f, 0.05, 0.25, 0, 'sine'); }], ['Plop', 50, f => { toon(300 * f, 0.25, 0.09, 0, 'sine'); toon(520 * f, 0.18, 0.08, 0.05, 'sine'); }], ['Robot', 70, f => { toon(440 * f, 0.07, 0.06, 0, 'square'); toon(880 * f, 0.07, 0.07, 0.06, 'square'); }], ['Xylofoon', 90, f => { toon([523, 587, 659, 784, 880][Math.floor(Math.random() * 5)] * 2, 0.16, 0.3, 0, 'sine'); }]];
const klik = (f = 1) => { (KLIKKEN[buit.klik] || KLIKKEN[0])[2](f); try { navigator.vibrate?.(9); } catch { /* niets */ } };
const tik = () => toon(760, 0.08, 0.05);
function scheur() { if (stil) return; try { ac ??= new AudioContext(); const n = ac.sampleRate * 0.45, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.4 ? 1 : 0.25) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = 0.22; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch { /* geen geluid */ } }
addEventListener('click', e => { if (e.target.closest?.('.knop,.rond,.pijl,.tabs button,.doosje,.hulpknop')) tik(); }, true);
let meldT; function meld(t, ms = 1900) { $('melding').textContent = t; $('melding').hidden = false; clearTimeout(meldT); meldT = setTimeout(() => { $('melding').hidden = true; }, ms); }
function venster(h) { $('venster').innerHTML = h; $('venster').showModal(); }

// ---------- Munten en levels ----------
const LV = n => 40 * n * (n + 1) / 2; // punten nodig voor level n+1
function stand() {
  let l = 1; while (buit.xp >= LV(l)) l++; const a = LV(l - 1), b = LV(l);
  $('level').firstElementChild.textContent = l; $('level').querySelector('i').style.width = (buit.xp - a) / (b - a) * 100 + '%'; $('munt').lastElementChild.textContent = getal(buit.munt); return l;
}
function verdien(m, x = 0) { const v = stand(); buit.munt += m; buit.xp += x; bewaar.zet('buit', buit); const na = stand(); $('munt').classList.remove('op'); void $('munt').offsetWidth; $('munt').classList.add('op'); if (na > v) { setTimeout(() => { roep('Level ' + na + '!'); [660, 880, 1100, 1320].forEach((f, i) => toon(f, 0.12, 0.16, i * 0.09)); }, 500); } }
let roepT; const roep = t => { $('reeks').innerHTML = `<b>${esc(t)}</b>`; clearTimeout(roepT); roepT = setTimeout(() => { $('reeks').innerHTML = ''; }, 1000); };

// ---------- Schermen ----------
const vrijgave = () => { $('eind').hidden = true; W.draai = 0; W.toonSpook([], 0, 0, null); W.toonDoel(null); bord.doel(null); };
function toonScherm(s) {
  scherm = s; for (const n of ['thuis', 'kast', 'verz', 'kamer', 'bouw', 'vrij']) $('s-' + n).hidden = n !== s;
  const spel = s === 'bouw' || s === 'vrij'; $('tabs').hidden = spel; $('links').hidden = !spel; $('level').hidden = spel; $('munt').hidden = s === 'vrij';
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('aan', b.dataset.s === s));
  doek.style.visibility = ['kast', 'verz', 'kamer'].includes(s) ? 'hidden' : ''; W.vuil = true; $('fotobord').hidden = !((s === 'thuis' || s === 'bouw') && nu?.soort === 'foto');
  if (s === 'kast' && !getoond) filter(); if (s === 'verz') toonVerzameling(); if (s === 'kamer') toonKamers();
}
const rang = n => (n >= 2000 ? ['Meesterwerk', '#e0397b'] : n >= 800 ? ['Reuzendoos', '#8d4be0'] : n >= 250 ? ['Grote doos', '#1f8fec'] : ['Doos', '#33b32a']);

// ---------- Beginscherm: de set op het bureau ----------
let decorstuk = [];
const weg = () => { decorstuk.forEach(o => W.scene.remove(o)); decorstuk = []; };
const kanEcht = num => (num in echtIx || num in lijkIx) && !W?.nep, soortVan = num => (W?.nep ? 'foto' : num in echtIx ? 'echt' : num in lijkIx ? 'na' : 'foto'), bronVan = n => (n in echtIx ? n : Array.isArray(lijkIx[n]) ? lijkIx[n][0] : n), bord = new Bord($('fotobord'));
// Het 3D-model in precies het aantal stappen van de echte set: wat het model te veel telt (losse armen, haakjes), gaat mee met de steen ervoor.
const echtStap = new Map();
function echtStappen(num) {
  if (echtStap.has(num)) return echtStap.get(num); const l = echtKlaar.get(num), te = l.length - (op.get(num)[5] || l.length); let uit = l;
  if (te > 0) { const m = s => s.v[1] * s.v[2] * s.v[3], klein = new Set(l.map((s, i) => [m(s), i]).slice(1).sort((a, b) => a[0] - b[0]).slice(0, te).map(e => e[1])); uit = []; l.forEach((s, i) => { if (klein.has(i)) (uit.at(-1).mee ??= []).push(s); else uit.push({ ...s }); }); }
  echtStap.set(num, uit); return uit;
}
function maakNu(num) {
  const set = op.get(num), oud = bewaar.lees('b:' + num) || {}, soort = echtKlaar.has(num) ? 'echt' : 'foto', stappen = soort === 'echt' ? echtStappen(num) : Array.from({ length: set[5] }, (_, i) => ({ i }));
  // Werk uit een oudere versie telt mee: evenveel stenen als je al had gezet.
  const k = oud.wijze === 'opdracht' ? oud.klaar || [] : [], klaar = oud.soort === soort ? k.filter(i => i < stappen.length) : [...Array(Math.min(k.length, stappen.length)).keys()];
  nu = { num, set, soort, na: soort === 'echt' && !(num in echtIx), stappen, klaar: klaar.length < stappen.length ? klaar : [] };
}
// Haalt zo nodig eerst het echte 3D-model op.
let wacht = 0;
// Zonder internet: alleen sets die op dit apparaat staan (of die het spel zelf verzint).
let er = null;
const speelbaar = n => !er || W?.nep || er.has(bronVan(n)) || typeof lijkIx[n] === 'string';
async function kijkNet(weg = !navigator.onLine) { const was = !!er; er = weg ? await offline.aanwezig().catch(() => new Set()) : null; if (was !== !!er && meta) { if (scherm === 'kast' || getoond) filter(); if (nu) meld(er ? 'Je bent offline. Je ziet alleen sets die op dit apparaat staan.' : 'Je hebt weer internet.', 3500); } }
addEventListener('offline', () => kijkNet(true)); addEventListener('online', () => kijkNet(false));
async function zetNeer(num) {
  const beurt = ++wacht;
  if (kanEcht(num) && !echtKlaar.has(num)) {
    meld('De echte set uit de kast pakken…', 20000);
    try { echtKlaar.set(num, num in echtIx ? await laadEcht(num, W) : await maakNa(op.get(num), lijkIx[num], W, meta.kleuren)); } catch (e) { console.error(e); if (beurt !== wacht) return; await kijkNet(true); if (nu) return meld('Deze set staat nog niet op je apparaat. Probeer het opnieuw als je internet hebt.', 4500); return zetNeer((keuze.find(s => speelbaar(s[0])) || namaak.find(s => typeof lijkIx[s[0]] === 'string'))[0]); }
    if (beurt !== wacht) return; if (echtKlaar.has(num)) $('melding').hidden = true;
    for (const oud of [...echtKlaar.keys()].slice(0, -6)) if (oud !== nu?.num && oud !== num) { echtKlaar.delete(oud); echtStap.delete(oud); modelFotos.delete(oud); if (![...echtKlaar.keys(), nu?.num].some(n => n && bronVan(n) === bronVan(oud))) vergeet(bronVan(oud), W); }
  }
  maakNu(num); bewaar.zet('nu', num); naarHuis();
}
function naarHuis() {
  if (st) { st.auto = false; slaOp(); } st = null; vrijgave(); weg(); W.leeg(); const { set, num, stappen, soort } = nu, echt = soort === 'echt', r = rang(set[5]), dk = doosKleur(set), staand = innerWidth < innerHeight; W.grof = true; toonScherm('thuis');
  if (echt) {
    for (const s of stappen) zetStap(s, false); const o = W.omvang(stappen), R = o.straal + 1.6; bureau(R);
    const d = doos3d(() => modelFoto(num), set[1], [num.replace(/-1$/, ''), String(set[2])], dk, tint(dk, -0.4), () => { W.vuil = true; }, fotoUrl(set)), sch = Math.max(1, R / 11);
    d.scale.setScalar(sch); if (staand) d.position.set(-R * 0.55, 6 * sch, -R - 4); else d.position.set(-R - 9 * sch, 6 * sch, -R * 0.45); d.rotation.y = staand ? 0.2 : 0.42; W.scene.add(d); decorstuk.push(d); zakken(R, staand);
  } else { leegBureau(); bord.bouwt = false; bord.af = false; bord.laad(stappen.length || 1, fotoUrls(set), () => '#9fb0bc', nu.klaar); }
  const na = nu.klaar.length, tot = stappen.length, zn = zakjes(num), model = echt && echtKlaar.get(num).length < set[5] ? ` (${getal(tot)} in het 3D-model)` : '';
  $('rang').textContent = nu.na ? 'Nagemaakt' : echt ? r[0] : 'Fotopuzzel'; $('rang').style.background = nu.na ? '#e8752a' : echt ? r[1] : '#8d4be0'; $('naam').textContent = set[1];
  $('info').textContent = [num.replace(/-1$/, ''), set[2], set[5] ? getal(set[5]) + (set[5] === 1 ? ' steen' : ' stenen') + model : 'aantal stenen niet bekend', zn ? `zakjes 1 t/m ${zn}` : 'aantal zakjes niet bekend'].join(' · ');
  const ef = $('echtkaart'), u = echt && fotoUrl(set); ef.hidden = true; ef.innerHTML = ''; if (u && (fotoGoed || fotoMis < 4)) { const im = new Image(); im.className = 'echtfoto'; im.alt = 'Foto van de echte set'; im.onload = () => { ef.hidden = false; }; im.src = u; ef.append(im, Object.assign(document.createElement('b'), { textContent: 'De echte set' })); }
  $('start').hidden = !tot; $('start').textContent = na && na < tot ? 'Verder!' : echt ? 'Bouwen!' : 'Puzzelen!'; stand(); beeld(); W.draai = 0;
}
// Hoge bouwwerken: de kamer groeit mee, zodat de muren in beeld blijven.
const bureau = R => { ondergrond(W, R); W.schaal(Math.max(1, R / 17, W.omvang((st || nu).stappen).hoog * 0.05)); };
// Achter het fotobord staat alleen de speelkamer.
const leegBureau = () => { if (W.nep) return; ondergrond(W, 12); if (W.onder) W.onder.visible = false; };
const ZAK = ['#ff5a4d', '#2a9df4', '#ffc928', '#4cb944', '#9a63e0', '#ff8a2b'];

function zakken(R, staand, vanaf = 0) {
  const f = Math.max(0.8, R / 13), n = Math.min(vanaf + 5, zakjes(nu.num));
  for (let i = vanaf; i < n; i++) { const z = zakje3d(i + 1, ZAK[i % 6]), j = i - vanaf; z.scale.setScalar(f); z.rotation.set(-Math.PI / 2 + 0.06, 0, (j % 2 ? -0.35 : 0.4) + j * 0.1); z.rotation.order = 'XYZ'; if (staand) z.position.set((j - (n - vanaf - 1) / 2) * 4.6 * f, 0.4 + j * 0.25, R + 5 * f); else z.position.set(R + 5.5 * f + (j % 2) * 5 * f, 0.5 + (j >> 1) * 1.7 * f, -R * 0.25 + (j % 3) * 3.4 * f); z.nr = i; W.scene.add(z); decorstuk.push(z); }
}
function blader(d) { const kies = nu.na ? namaak : nu.soort === 'echt' || !kanEcht(keuze[0][0]) ? keuze : puzzels, kl = kies.filter(s => speelbaar(s[0])), l = kl.length > 2 ? kl : [...kl, ...namaak.filter(s => speelbaar(s[0]))], i = l.findIndex(s => s[0] === nu.num); return zetNeer(l[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + l.length) % l.length][0]); }

// Hoeveel ruimte de knoppen innemen, zodat het bouwwerk altijd vrij in beeld staat.
function beeld() {
  const w = innerWidth, h = innerHeight, staand = w < h; if (W.w !== w || W.h !== h) { Object.assign(doek.style, { width: w + 'px', height: h + 'px' }); W.pasMaat(w, h); }
  if (scherm === 'vrij') { const smal = w <= 700; const o = W.omvang(); return W.kijk(0, 1.5, 0, Math.max(13, (o?.straal || 0) + 2), smal ? { l: 0, r: 0, t: 70, b: 320 } : { l: 350, r: 0, t: 70, b: 70 }, [0.45, 0.72]); }
  if (nu.soort === 'foto') {
    const bouwt = scherm === 'bouw', naast = bouwt && w >= 900 && w / h >= 1.25, dicht = bouwt && st.dicht, lr = naast ? Math.min(460, Math.max(340, w * 0.26)) : 0, lh = Math.min(300, Math.max(215, h * 0.33)), smal = w <= 700;
    $('s-bouw').style.setProperty('--lr', lr + 'px'); $('s-bouw').style.setProperty('--lh', lh + 'px'); W.kijk(0, 5, 0, 15, { l: 0, r: 0, t: 0, b: 0 }, [0.2, 0.16]);
    const l = bouwt && !smal ? 184 : smal ? (bouwt ? 8 : 58) : 90, r = bouwt && !smal ? (dicht ? 184 : lr + 166) : l, t = bouwt ? (smal ? 196 : 78) : h < 620 ? 150 : 206, b = bouwt ? (dicht ? 118 : naast ? 14 : lh + 10) : 212;
    bord.maat([l, t, w - l - r, Math.max(90, h - t - b)]); if (bouwt && !dicht) { const n = open()[0]; if (n !== undefined) bord.doel(n); } return;
  }
  const o = W.omvang((st || nu).stappen), r = Math.max(o.straal + 1, o.hoog * 0.62);
  if (scherm === 'bouw') {
    const naast = w >= 900 && w / h >= 1.25, dicht = st.dicht, lr = naast ? Math.min(460, Math.max(340, w * 0.26)) : 0, lh = Math.min(300, Math.max(215, h * 0.33));
    $('s-bouw').style.setProperty('--lr', lr + 'px'); $('s-bouw').style.setProperty('--lh', lh + 'px');
    W.kijk(0, o.hoog * 0.44, 0, r * (dicht ? 1.35 : 1.08), { l: 0, r: naast && !dicht ? lr : 0, t: staand ? 150 : 74, b: dicht ? 120 : naast ? 10 : lh }, [0.5, 0.45]);
  } else W.kijk(0, o.hoog * 0.45, 0, staand ? r * 1.22 : r * 1.12, { l: 0, r: 0, t: h < 620 ? 130 : 190, b: 205 }, [0.32, 0.3]);
}

// ---------- Kast met alle sets ----------
const doosje = (set, af = false) => `<button class="doosje${af ? ' model' : ''}" data-set="${esc(set[0])}" style="--k:${doosKleur(set)};--kd:${tint(doosKleur(set), -0.4)}"><span class="doos"><b>${esc(set[1])}</b><i class="balk"></i><i class="foto">${fotoTag(set)}</i>${kanEcht(set[0]) && !af ? `<i class="ster${set[0] in echtIx ? '' : ' na'}">${set[0] in echtIx ? '3D-model' : 'Nagemaakt'}</i>` : ''}<small>${esc(set[0].replace(/-1$/, ''))} ${set[5] ? `<b class="st">${getal(set[5])} st.</b>` : ''}</small></span></button>`;
function filter() {
  const q = $('q').value.toLowerCase().trim().split(/\s+/).filter(Boolean), t = $('thema').value, j = $('jaar').value, ook = $('ook').checked, o = $('orde').value;
  $('ook').parentElement.hidden = bak !== 'foto'; $('soorten').querySelectorAll('button').forEach(b => b.classList.toggle('aan', b.dataset.k === bak));
  const past = sets.filter(s => speelbaar(s[0]) && (ook || s[5] > 0 || kanEcht(s[0])) && (t === '' || s[3] === +t) && (j === '' || (+j > 3000 ? s[2] === j - 2000 : Math.floor(s[2] / 10) * 10 === +j)) && q.every(w => s.zoek.includes(w)));
  lijst = past.filter(s => soortVan(s[0]) === bak); const naast = ['echt', 'na', 'foto'].filter(b => b !== bak).map(b => [b, past.filter(s => soortVan(s[0]) === b).length]).filter(b => b[1])[0] || ['echt', 0], ander = naast[1]; elders = naast[0];
  if (o === 'mix') lijst.sort(q.length ? (a, b) => (b[0].startsWith(q[0]) - a[0].startsWith(q[0])) || b[5] - a[5] : (a, b) => a.mix - b.mix);
  else lijst.sort({ nieuw: (a, b) => b[2] - a[2] || b[5] - a[5], oud: (a, b) => a[2] - b[2], groot: (a, b) => b[5] - a[5], klein: (a, b) => a[5] - b[5], naam: (a, b) => a[1].localeCompare(b[1]) }[o]);
  $('aantal').textContent = lijst.length ? `${getal(lijst.length)} ${{ echt: 'sets om echt te bouwen', na: 'nagemaakte sets', foto: 'fotopuzzels' }[bak]}${er ? ' op je apparaat' : ''}` : ander ? 'Hier niet gevonden.' : 'Geen sets gevonden. Probeer een ander woord.'; $('ander').hidden = !ander || !q.length; $('ander').textContent = `Bekijk ${getal(ander)} bij ${{ echt: 'Echt bouwen', na: 'Nagemaakt', foto: 'Fotopuzzels' }[elders]}`; $('rek').innerHTML = ''; getoond = 0; meerDozen();
}
function meerDozen() { if (getoond < lijst.length) { $('rek').insertAdjacentHTML('beforeend', lijst.slice(getoond, getoond += 48).map(s => doosje(s)).join('')); volg($('rek')); } }
function toonVerzameling() {
  const klaarSets = [...new Set((bewaar.lees('af') || []).map(a => a[0]))].filter(n => op.has(n)), m = (bewaar.lees('lijst') || []).filter(n => op.has(n) && bewaar.lees('b:' + n)?.klaar?.length);
  $('verzleeg').hidden = klaarSets.length > 0; $('af').innerHTML = klaarSets.map(n => doosje(op.get(n), true)).join(''); $('mijnvak').hidden = !m.length; $('mijn').innerHTML = m.map(n => doosje(op.get(n))).join(''); volg($('s-verz')); $('wisvak').hidden = !klaarSets.length && !m.length;
}
// Zonder 3D (oude browser) kun je nog steeds alle sets met hun foto bouwen.
function nepWereld() { const niets = () => {}; return { nep: true, stenen: new Map(), ctl: {}, scene: { add: niets, remove: niets }, foto: () => '', fotoVan: () => '', omvang: () => ({ straal: 10, hoog: 5 }), ...Object.fromEntries(['kijk', 'pasMaat', 'leeg', 'zet', 'haal', 'toonDoel', 'toonSpook', 'beweeg', 'wijs'].map(n => [n, niets])) }; }
function kiesKamer(i) { buit.kamer = i; bewaar.zet('buit', buit); const K = KAMERS[i]; if (!W.nep) { kamer(W, K); spulletjes(W, buit.spul.filter(n => !buit.uit.includes(n))); } const s = document.documentElement.style; s.setProperty('--muur', K.muur); s.setProperty('--hout', K.hout[1]); }
const spulFotos = new Map();
const prijs = p => `<i class="m"></i> ${p}`;
function toonKamers() {
  const kaart = (soort, id, naam, stand, aan, plaat) => `<button data-koop="${soort}:${id}" class="${aan ? 'aan' : ''}">${plaat}<b>${naam}</b>${stand}</button>`, keus = (los, aan, p) => (aan ? 'In gebruik' : los ? 'Kiezen' : prijs(p));
  $('winkel').innerHTML = `<h3>Hulpjes</h3><div class="kamers">${kaart('magneet', 3, '3 magneten', prijs(40), false, `<i class="k mag">${svg(ICO.magneet)}</i>`)}${kaart('magneet', 10, '10 magneten', prijs(110), false, `<i class="k mag">${svg(ICO.magneet)}</i>`)}</div><p class="uitleg">Een magneet zet 10 stenen tegelijk op hun plek. Je hebt er ${buit.magneet}.</p>
  <h3>Spulletjes</h3><div class="kamers">${Object.entries(SPULLEN).map(([n, [naam, p]]) => { const h = buit.spul.includes(n), aan = h && !buit.uit.includes(n); return kaart('spul', n, naam, h ? (aan ? 'Staat in je kamer' : 'Neerzetten') : prijs(p), aan, `<i class="k spul"><img alt="" src="${spulFoto(n)}"></i>`); }).join('')}</div>
  <h3>Kamers</h3><div class="kamers">${KAMERS.map((k, i) => kaart('kamer', i, k.naam, keus(buit.los.includes(i), i === buit.kamer, k.prijs), i === buit.kamer, `<i class="k" style="--m:${k.muur};--h:${k.hout[1]}"></i>`)).join('')}</div>
  <h3>Bouwplateaus</h3><div class="kamers">${PLATEAUS.map((k, i) => kaart('plateau', i, k.naam, keus(buit.plos.includes(i), i === buit.plateau, k.prijs), i === buit.plateau, `<i class="k plat" style="--m:${k.kleur};--h:${k.rand}"><u></u></i>`)).join('')}</div>
  <h3>Klikgeluid</h3><div class="kamers">${KLIKKEN.map(([naam, p], i) => kaart('klik', i, naam, keus(buit.klos.includes(i), i === buit.klik, p), i === buit.klik, `<i class="k mag">${svg(ICO.noot)}</i>`)).join('')}</div>`;
}
function spulFoto(n) { if (!spulFotos.has(n)) spulFotos.set(n, W.fotoVan(g => spulletjes({ kamer: g }, [n]), 260, 200)); return spulFotos.get(n); }
$('winkel').onclick = e => {
  const b = e.target.closest('[data-koop]'); if (!b) return; const [soort, id] = b.dataset.koop.split(':'), i = +id, top = $('s-kamer').scrollTop;
  const betaal = p => { if (buit.munt < p) { meld(`Je hebt nog ${getal(p - buit.munt)} munten nodig.`); return false; } buit.munt -= p; roep('Gekocht!'); toon(990, 0.14, 0.12); toon(1320, 0.14, 0.2, 0.1); return true; };
  if (soort === 'magneet') { if (!betaal(i === 3 ? 40 : 110)) return; buit.magneet += i; }
  if (soort === 'spul') { if (!buit.spul.includes(id)) { if (!betaal(SPULLEN[id][1])) return; buit.spul.push(id); } else buit.uit = buit.uit.includes(id) ? buit.uit.filter(n => n !== id) : [...buit.uit, id]; }
  if (soort === 'kamer') { if (!buit.los.includes(i)) { if (!betaal(KAMERS[i].prijs)) return; buit.los.push(i); } buit.kamer = i; }
  if (soort === 'plateau') { if (!buit.plos.includes(i)) { if (!betaal(PLATEAUS[i].prijs)) return; buit.plos.push(i); } buit.plateau = i; W.plateau = PLATEAUS[i]; }
  if (soort === 'klik') { if (!buit.klos.includes(i)) { if (!betaal(KLIKKEN[i][1])) return; buit.klos.push(i); } buit.klik = i; klik(); }
  kiesKamer(buit.kamer); bewaar.zet('buit', buit); toonKamers(); stand(); toonMagneet(); $('s-kamer').scrollTop = top;
};

// ---------- Bouwen: zakje openen, juiste steentje zoeken ----------
const zakVan = i => Math.min(st.n - 1, Math.floor(i / st.stappen.length * st.n));
const lidVan = i => st.lids[i];
const zakBegin = z => Math.ceil(z * st.stappen.length / st.n - 1e-9), PORTIE = 24; // een groot zakje komt in handjes in de bak
const portieVan = i => { const z = zakVan(i); return z * 1000 + Math.floor((i - zakBegin(z)) / PORTIE); };
function open() { // stappen die nu aan de beurt zijn, de eerste is de gezochte steen
  const t = st.stappen, rest = []; for (let i = 0; i < t.length; i++) if (!st.klaar.has(i)) rest.push(i);
  if (!rest.length) return []; const z = portieVan(rest[0]); if (st.soort === 'foto') return rest.filter(i => portieVan(i) === z); const y = Math.round(t[rest[0]].y);
  return rest.filter(i => portieVan(i) === z && (Math.round(t[i].y) === y || (t[i].y <= y + 3 && !W.grof && W.vastgeklikt(t[i].v, t[i].r, t[i].x, t[i].y, t[i].z))));
}
const shard = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(h % meta.shards).padStart(2, '0'); };
async function laadBak(num) {
  const d = (await (await uitpak(`data/dozen/${shard(num)}.bin`)).json())[num] || [[], [], []], [l, r, f] = d, bak = []; let rest = 0;
  for (let i = 0; i < l.length; i += 3) bak.push({ v: meta.vormen[l[i]], k: l[i + 1], n: l[i + 2] });
  for (let i = 0; i < f.length; i += 4) bak.push({ v: POP, k: f.slice(i, i + 3), n: f[i + 3] });
  for (let i = 1; i < r.length; i += 2) rest += r[i];
  bak.sort((a, b) => b.v[1] * b.v[2] * b.v[3] - a.v[1] * a.v[2] * a.v[3] || lid(b.v, b.k).localeCompare(lid(a.v, a.k))); return { bak, rest };
}
async function begin() {
  const doel = nu, echt = nu.soort === 'echt'; let d; if (!echt) { meld('De echte onderdelen zoeken…', 20000); try { d = await onderdelen(nu.num, nu.stappen.length); } catch (e) { console.error(e); return meld('Deze doos gaat niet open. Kijk of je internet hebt.', 4000); } $('melding').hidden = true; } if (doel !== nu || scherm !== 'thuis') return;
  const s = echt ? nu.stappen : d.map(q => ({ d: q })), zn = zakjes(nu.num);
  st = { ...nu, wijze: 'opdracht', stappen: s, klaar: new Set(nu.klaar), n: zn && zn <= s.length ? zn : 1, bekend: zn > 0, reeks: 0, lids: s.map(q => (echt ? lid(q.v, q.k) : 'd' + q.d)) }; st.pad = [...st.klaar];
  weg(); W.leeg(); if (echt) for (const i of st.klaar) zetStap(s[i], false); else { bord.bouwt = true; bord.af = false; bord.laad(s.length, fotoUrls(st.set), i => { const k = deel(s[i].d)[1]; return k < 0 ? '#9aa7b0' : hex(k); }, st.klaar); } const pf = st.set[9] && (fotoGoed || fotoMis < 4); $('planfoto').hidden = !echt && !pf; $('planfoto').src = pf ? fotoUrl(st.set, 250) : echt ? modelFoto(st.num) : staal(-1, hex); toonScherm('bouw'); sluitZak(st.klaar.size > 0 && zakVan(open()[0]) === zakVan(st.pad.at(-1)));
}
function sluitZak(meteen) {
  const z = zakVan(open()[0]); st.zak = z; weg(); if (meteen) { st.dicht = false; vulLade(true); beeld(); return ververs(); }
  st.dicht = true; $('s-bouw').classList.add('dicht'); $('lade').classList.add('dicht'); $('zoekt').hidden = true; W.toonDoel(null); bord.doel(null); $('open').hidden = false; $('open').textContent = st.bekend ? `Open zakje ${z + 1} van ${st.n}` : 'Open de doos';
  if (st.soort === 'foto') { leegBureau(); beeld(); tel(); if (st.auto) $('open').click(); return; }
  const R = W.omvang(st.stappen).straal + 1.6; bureau(R); zakken(R, innerWidth < innerHeight, z);
  const q = decorstuk.find(d => d.nr === z), g = Math.max(1.1, R / 8.5); if (q) { q.scale.setScalar(g); q.rotation.z = 0.18; if (st.klaar.size) q.position.set(R * 0.35, 0.6, R + 4.6 * g); else q.position.set(0, 0.5, 0); } beeld(); tel(); if (st.auto) $('open').click();
}
$('open').onclick = () => {
  const s = st, z = decorstuk.find(q => q.nr === st.zak); $('open').hidden = true; scheur(); if (!z) return openLade();
  const p = z.position.clone(), r = z.rotation.clone();
  W.beweeg(rust ? 1 : 620, f => { const g = Math.min(1, f * 2); z.position.set(p.x * (1 - g * 0.7), p.y + g * 9, p.z + g * 2); z.rotation.set(r.x + g * 1.2, 0, r.z * (1 - g) + (f > 0.45 ? Math.sin(f * 70) * 0.13 : 0)); const q = f > 0.85 ? 1 + (f - 0.85) * 4 : 1; z.scale.multiplyScalar(1); z.children[0].scale.set(q, q, q); }, () => { if (st !== s) return; toon(300, 0.2, 0.12); W.scene.remove(z); openLade(); });
};
function openLade() { st.dicht = false; $('s-bouw').classList.remove('dicht'); vulLade(); beeld(); ververs(); if (st.auto) autoLus(); }
// Alle stenen van dit zakje liggen door elkaar in de bak.
function vulLade(snel) {
  $('s-bouw').classList.remove('dicht'); $('lade').classList.remove('dicht'); $('open').hidden = true; weg(); if (st.soort === 'echt') { const R = W.omvang(st.stappen).straal + 1.6; bureau(R); if (st.bekend) zakken(R, innerWidth < innerHeight, st.zak + 1); } $('stukjes').classList.toggle('kaart', st.soort === 'foto');
  st.portie = portieVan(open()[0]); const m = []; st.stappen.forEach((s, i) => { if (portieVan(i) === st.portie && !st.klaar.has(i)) m.push([lidVan(i)]); });
  let h = 9; const mix = m.map(e => [e, (h = (h * 16807) % 2147483647)]).sort((a, b) => a[1] - b[1]).map(e => e[0]);
  $('stukjes').replaceChildren(...mix.map(([k], i) => { const s = st.stappen.find((_, j) => lidVan(j) === k), b = document.createElement('button'), im = document.createElement('img'); im.alt = ''; zetStukFoto(im, s); im.style.setProperty('--d', ((i * 47) % 70 - 35) + 'deg'); b.dataset.p = k; b.setAttribute('aria-label', s.d !== undefined ? deel(s.d)[0] : naam(s.v) + (Array.isArray(s.k) ? '' : ', ' + kleurNaam(s.k))); b.append(im); if (!snel) { b.classList.add('val'); b.style.animationDelay = i * 28 + 'ms'; } return b; })); legStukjes();
}
function legStukjes() {
  const b = $('stukjes'), l = [...b.children], w = b.clientWidth, h = b.clientHeight; if (!l.length || !w || !h) return;
  let maat = 40; for (let q = 40; q < 170; q += 2) if (Math.floor(w / q) * Math.floor(h / (q * 0.88)) >= l.length) maat = q; const kol = Math.max(1, Math.floor(w / maat)), r = Math.ceil(l.length / kol), sx = w / kol, sy = h / Math.max(r, 1), m = Math.min(maat * 1.2, 158);
  l.forEach((e, i) => { const x = (i % kol + 0.5) * sx + ((i * 31) % 11 - 5) * maat / 90, y = (Math.floor(i / kol) + 0.5) * sy + ((i * 17) % 9 - 4) * maat / 90; Object.assign(e.style, { width: m + 'px', height: m * 0.9 + 'px', left: x - m / 2 + 'px', top: y - m * 0.45 + 'px' }); });
}
new ResizeObserver(legStukjes).observe($('stukjes'));
function tel() { $('plantel').textContent = `${getal(st.klaar.size)} / ${getal(st.stappen.length)}`; $('zaktel').textContent = st.bekend ? `Zakje ${st.zak + 1} van ${st.n}` : 'Stenen uit de doos'; let a = 0, b = 0; for (let i = 0; i < st.stappen.length; i++) if (zakVan(i) === st.zak) { a++; if (st.klaar.has(i)) b++; } $('meter').style.width = b / a * 100 + '%'; }
function ververs() {
  tel(); const l = open(), n = l[0]; if (n === undefined || st.dicht) return; const k = lidVan(n), zelfde = l.filter(i => lidVan(i) === k); st.zoek = k; if (portieVan(n) !== st.portie) vulLade(st.auto); const m = new Map(); st.stappen.forEach((_, i) => { if (portieVan(i) === st.portie && !st.klaar.has(i)) m.set(lidVan(i), (m.get(lidVan(i)) || 0) + 1); });
  for (const b of [...$('stukjes').children]) { const q = m.get(b.dataset.p) || 0; if (!q) b.remove(); else m.set(b.dataset.p, q - 1); b.classList.toggle('tip', !!st.tip && b.dataset.p === k); }
  $('zoekt').hidden = false; zetStukFoto($('zoekfoto'), st.stappen[n]); $('zoeknaam').textContent = st.soort === 'foto' ? deel(st.stappen[n].d)[0] : ''; $('zoektel').textContent = zelfde.length > 1 ? '×' + zelfde.length : ''; if (st.soort === 'foto') bord.doel(n); else W.toonDoel(zelfde.map(i => st.stappen[i])); $('undo').disabled = !st.pad.length;
}
function plaats(i, van) {
  if (i === undefined || st.klaar.has(i)) return; const s = st, q = s.stappen[i], im = van?.querySelector?.('img') ?? van, r = im?.getBoundingClientRect(), foto = s.soort === 'foto', p = foto ? bord.cel(i) : W.opScherm(q);
  s.klaar.add(i); s.pad.push(i); s.tip = false; s.reeks++; const nr = s.reeks, zak = s.zak, af = s.klaar.size === s.stappen.length, volgendZak = !af && zakVan(open()[0]) !== zak;
  const land = () => { if (st !== s) return; if (s.klaar.has(i)) foto ? bord.zet(i) : zetStap(q); klik(1 + (nr % 8) * 0.06); if (nr % 10 === 0) { roep(['Lekker bezig!', 'Topper!', 'Wow!', 'Bouwheld!'][(nr / 10 - 1) % 4]); verdien(5); } if (af) return klaar(); if (volgendZak && s.klaar.size) { verdien(5); roep('Zakje leeg!'); setTimeout(() => { if (st === s) sluitZak(); }, rust ? 0 : 750); } else ververs(); };
  verdien(1, 1); const eigen = van?.closest?.('#stukjes button') ?? (sleepKnop?.isConnected ? sleepKnop : null); sleepKnop = null; if (eigen?.dataset.p === lidVan(i)) eigen.remove(); if (volgendZak || af) { W.toonDoel(null); bord.doel(null); } if (!r || rust || s.auto) { land(); return; }
  if (!volgendZak && !af) ververs(); const v = Object.assign(document.body.appendChild(new Image()), { src: im.src, className: 'zweef', alt: '' });
  v.animate([{ transform: `translate(${r.left + r.width / 2 - 55}px,${r.top + r.height / 2 - 47}px) scale(1.1)` }, { transform: `translate(${p.x - 55}px,${p.y - 110}px) scale(${Math.max(0.3, Math.min(1.2, p.r / 42))})` }], { duration: 230, easing: 'cubic-bezier(.4,0,.5,1)' }).onfinish = () => { v.remove(); land(); };
}
function probeer(b) { // tik op een steentje in de bak
  if (st.dicht || st.auto || st.trekt) return; const i = open().find(j => lidVan(j) === b.dataset.p && lidVan(j) === st.zoek);
  if (i !== undefined) return plaats(i, b); st.reeks = 0; toon(190, 0.16, 0.14, 0, 'square'); b.classList.remove('fout'); void b.offsetWidth; b.classList.add('fout');
}
let sleep = null, sleepKnop = null;
$('stukjes').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); sleep = { b, x: e.clientX, y: e.clientY, id: e.pointerId }; });
addEventListener('pointermove', e => { if (!sleep || e.pointerId !== sleep.id || (!sleep.el && Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y) < 10)) return; if (!sleep.el) { sleep.el = Object.assign(document.body.appendChild(new Image()), { src: sleep.b.firstChild.src, className: 'zweef', alt: '' }); sleep.b.style.opacity = 0.3; } sleep.el.style.transform = `translate(${e.clientX - 55}px,${e.clientY - 75}px)`; });
const dichtbij = (x, y) => { if (st.soort === 'foto') return bord.raak(x, y) ? open().find(i => lidVan(i) === st.zoek) : undefined; let best, a = 50; for (const i of open()) if (lidVan(i) === st.zoek) { const p = W.opScherm(st.stappen[i]), d = Math.hypot(p.x - x, p.y - y) - Math.max(p.r, 24); if (d < a) { a = d; best = i; } } return best; };
const laatLos = e => {
  if (!sleep || e.pointerId !== sleep.id) return; const s = sleep; sleep = null; s.b.style.opacity = ''; if (scherm !== 'bouw' || !st || e.type === 'pointercancel') return s.el?.remove(); if (!s.el) return probeer(s.b);
  const i = s.b.dataset.p === st.zoek ? dichtbij(e.clientX, e.clientY - 28) : undefined; if (i !== undefined) { sleepKnop = s.b; plaats(i, s.el); } s.el.remove(); if (i === undefined) { st.reeks = 0; toon(190, 0.16, 0.14, 0, 'square'); }
};
addEventListener('pointerup', laatLos); addEventListener('pointercancel', laatLos);
$('stukjes').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) probeer(b); });
$('tip').onclick = () => { if (st.dicht) return; st.tip = true; ververs(); };
$('undo').onclick = () => { const i = st.pad.pop(); if (i === undefined) return; zetAuto(false); st.klaar.delete(i); if (st.soort === 'foto') bord.weg(i); else for (const s of [st.stappen[i], ...(st.stappen[i].mee || [])]) { const f = [...W.stenen.values()].find(q => (s.m ? q.m === s.m : !q.m && q.x === s.x && q.y === s.y && q.z === s.z)); if (f) W.haal(f.id); } klik(0.6); st.reeks = 0; buit.munt = Math.max(0, buit.munt - 1); buit.xp = Math.max(0, buit.xp - 1); stand(); st.zak = zakVan(open()[0]); st.dicht = false; vulLade(true); ververs(); beeld(); };
function zetAuto(a) { st.auto = a; $('auto').classList.toggle('aan', a); $('auto').firstChild.innerHTML = svg(a ? ICO.stop : ICO.snel); }
// Snel bouwen: grote sets krijgen meer stenen per tik, zodat het nooit eindeloos duurt.
function autoLus(s = st) {
  if (st !== s || !s?.auto || s.dicht) return; const zak = s.zak, per = Math.ceil(s.stappen.length / 300); let i = 0, n = 0;
  for (; i < s.stappen.length && n < per; i++) if (!s.klaar.has(i)) { if (s.soort === 'foto') bord.zet(i); else zetStap(s.stappen[i], per < 4); s.klaar.add(i); s.pad.push(i); n++; }
  klik(1 + (s.klaar.size % 8) * 0.06); verdien(n, n); if (s.klaar.size === s.stappen.length) return klaar();
  s.zak = zakVan(open()[0]); if (s.zak !== zak) vulLade(true); ververs(); setTimeout(() => autoLus(s), 110);
}
function toonMagneet() { $('magneet').lastElementChild.textContent = '×' + buit.magneet; }
$('magneet').onclick = async () => {
  if (!st || st.dicht || st.auto || st.trekt) return; if (!buit.magneet) return meld('Magneten koop je in de winkel.');
  buit.magneet--; toonMagneet(); const s = st; s.trekt = true;
  for (let i = 0; i < 10 && st === s && !s.dicht; i++) { const n = open()[0]; if (n === undefined) break; const b = [...$('stukjes').children].find(q => q.dataset.p === lidVan(n)); plaats(n, b); await new Promise(r => setTimeout(r, rust ? 20 : 190)); }
  s.trekt = false;
};
$('auto').onclick = () => { zetAuto(!st.auto); autoLus(); };
function klaar() {
  zetAuto(false); const s = st, extra = Math.min(300, 25 + Math.round(s.stappen.length / 2)); tel(); W.toonDoel(null); bord.doel(null); if (s.soort === 'foto') bord.teken(true); $('lade').classList.add('dicht'); $('zoekt').hidden = true; st.dicht = true; beeld();
  const af = (bewaar.lees('af') || []).filter(([n, q]) => n !== s.num); af.unshift([s.num, s.soort]); bewaar.zet('af', af); bewaar.vast(); if (!rust) { W.draai = 0.012; W.ctl.minAzimuthAngle = -Infinity; W.ctl.maxAzimuthAngle = Infinity; feest(); }
  [523, 659, 784, 1047].forEach((f, i) => toon(f, 0.16, 0.25, i * 0.12)); slaOp();
  setTimeout(() => { if (st !== s) return; verdien(extra, 20); const mist = s.soort === 'echt' ? (s.set[5] || 0) - s.stappen.length : 0; $('eindnaam').textContent = s.set[1] + ' is af'; $('eindtekst').textContent = `${getal(s.stappen.length)} ${s.stappen.length === 1 ? 'steen' : 'stenen'} geplaatst.${mist > 0 ? ` De andere ${getal(mist)} ontbreken in het 3D-model.` : ''}${s.soort !== 'echt' ? '' : !s.na ? ` 3D-model: ${echtIx[s.num][1]}, LDraw OMR.` : ` Nagemaakt: dit lijkt op de set, maar zo bouw je de echte niet.${echtIx[bronVan(s.num)] ? ` Gemaakt van het model van ${op.get(bronVan(s.num))[1]} door ${echtIx[bronVan(s.num)][1]}, LDraw OMR, aangepast.` : ''}`}`; $('beloning').innerHTML = `<i class="m"></i> +${extra}`; $('eind').hidden = false; }, rust ? 100 : 1700);
}
function feest() { const kl = ['#ff5a4d', '#ffc928', '#2a9df4', '#4cb944', '#9a63e0', '#fff']; $('feest').innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${kl[i % 6]};animation-delay:${Math.random() * 0.8}s;--d:${(Math.random() - 0.5) * 300}px;--r:${Math.random() * 1200}deg"></i>`).join(''); setTimeout(() => { $('feest').innerHTML = ''; }, 4500); }
const stopDraai = () => { W.draai = 0; if (W.ctl.maxAzimuthAngle === Infinity) { W.ctl.minAzimuthAngle = -1.15; W.ctl.maxAzimuthAngle = 1.15; } };
$('eind').onclick = e => { const a = e.target.dataset.e; if (!a) return; $('eind').hidden = true; stopDraai(); if (a === 'volgende') { blader(1); } else beeld(); };


$('planfoto').onerror = () => { if (st?.soort === 'echt' && !$('planfoto').src.startsWith('data:')) $('planfoto').src = modelFoto(st.num); else $('planfoto').hidden = true; };
$('kopie').onclick = () => {
  if (st) slaOp(); const d = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(KAST)) d[k.slice(KAST.length)] = JSON.parse(localStorage.getItem(k)); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ spel: 'Brick-game', gegevens: d })], { type: 'application/json' })); a.download = `Brick-game verzameling ${new Date().toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); meld('Je reservekopie staat bij je downloads.', 3500);
};
$('terug').onclick = () => $('bestand').click();
// Voegt een reservekopie toe aan wat er al is: niets raakt kwijt, en van elke set blijft het bouwwerk met de meeste stenen.
$('bestand').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { const j = JSON.parse(await f.text()); if (j.spel !== 'Brick-game') throw 0; d = j.gegevens; } catch { return meld('Dit is geen reservekopie van Brick-game.', 3500); }
  const goed = n => typeof n === 'string' && op.has(n), af = bewaar.lees('af') || [], lijst = bewaar.lees('lijst') || [];
  for (const a of Array.isArray(d.af) ? d.af : []) if (goed(a?.[0]) && !af.some(b => b[0] === a[0])) af.push([a[0], String(a[1])]); bewaar.zet('af', af);
  for (const [k, v] of Object.entries(d)) { const n = k.slice(2);
    if (k.startsWith('b:') && goed(n) && v?.wijze === 'opdracht') { const w = { ...v, klaar: (typeof v.klaar === 'string' ? lang(v.klaar.slice(0, 2e5)) : v.klaar || []).filter(Number.isInteger).slice(0, 20000) }; if (w.klaar.length > (bewaar.lees(k)?.klaar?.length || 0)) { bewaar.zet(k, w); if (!lijst.includes(n)) lijst.push(n); } }
    else if (/^[bv]:/.test(k) && (goed(n) || n === 'vrij') && !bewaar.lees(k)) bewaar.zet(k, v); }
  bewaar.zet('lijst', lijst); if (d.buit?.xp > buit.xp) { const { munt, xp, spul, uit } = d.buit; bewaar.zet('buit', { ...buit, ...d.buit, munt: +munt || 0, xp: +xp || 0, spul: Array.isArray(spul) ? spul : [], uit: Array.isArray(uit) ? uit : [] }); }
  meld('Je verzameling is teruggezet.', 2000); setTimeout(() => location.reload(), 1200);
};
$('wis').onclick = () => venster('<h2>Verzameling resetten?</h2><p>Dit kun je niet terugdraaien. Je munten, je level en alles uit de winkel houd je.</p><div class="rij"><button class="knop oranje klein" data-m="wisaf">Alleen sets die af zijn</button><button class="knop oranje klein" data-m="wisalles">Ook sets die nog niet af zijn</button></div><div class="rij"><button class="knop groen klein" data-m="dicht">Niets wissen</button></div>');
$('plan').onclick = () => venster(`<img class="grootfoto" alt="${esc(st.set[1])}" src="${$('planfoto').src.startsWith('data:') ? $('planfoto').src : fotoUrl(st.set)}"><div class="rij"><button class="knop groen klein" data-m="dicht">Verder bouwen</button></div>`);

// ---------- Zelf bouwen ----------
const VRIJ = [[2, 4], [2, 3], [2, 2], [1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [2, 6], [2, 8]].flatMap(([a, b]) => [['steen', b, a, 3], ['plaat', b, a, 1]])
  .concat([['plaat', 4, 4, 1], ['plaat', 8, 4, 1], ['plaat', 8, 8, 1], ['plaat', 16, 8, 1], ['tegel', 1, 1, 1], ['tegel', 2, 1, 1], ['tegel', 4, 1, 1], ['tegel', 2, 2, 1], ['tegel', 4, 2, 1], ['hoeksteen', 2, 2, 3], ['hoekplaat', 2, 2, 1], ['springer', 2, 1, 1], ['rsteen', 1, 1, 3], ['rsteen', 2, 2, 3], ['rsteen', 4, 4, 3], ['rplaat', 1, 1, 1], ['rplaat', 2, 2, 1], ['rplaat', 4, 4, 1], ['rtegel', 1, 1, 1], ['rtegel', 2, 2, 1], ['schuin', 1, 2, 3], ['schuin', 2, 2, 3], ['schuin', 4, 2, 3], ['schuin', 2, 3, 3], ['schuin', 1, 2, 9], ['oschuin', 1, 2, 3], ['oschuin', 2, 2, 3], ['nok', 2, 2, 3], ['nok', 4, 2, 3], ['kaas', 1, 1, 2], ['kaas', 2, 1, 2], ['bol', 1, 2, 2], ['bol', 2, 2, 2], ['bol', 1, 4, 2], ['kegel', 1, 1, 3], ['kegel', 2, 2, 6], ['kegel', 4, 4, 6], ['schotel', 4, 4, 2], ['boog', 4, 1, 3], ['boog', 4, 1, 6], ['boog', 6, 1, 6], ['raam', 2, 1, 6], ['raam', 4, 1, 9], ['deur', 2, 1, 12], ['deur', 4, 1, 18], ['paneel', 2, 1, 6], ['hek', 4, 1, 3], ['wig', 4, 4, 1], ['wigl', 2, 4, 1], ['wigr', 2, 4, 1], ['gatsteen', 2, 1, 3], ['gatsteen', 4, 1, 3], ['balk', 5, 1, 3], ['balk', 9, 1, 3], ['as', 4, 1, 1], ['pen', 2, 1, 1], ['staaf', 4, 1, 1], ['rad', 1, 2, 5], ['rad', 1, 3, 6], ['wiel', 2, 4, 10], ['band', 2, 4, 10], ['bloem', 1, 1, 1], ['blad', 4, 3, 1], ['dsteen', 4, 4, 6], ['dsteen', 8, 4, 6], POP]);
const VRIJKLEUR = ['Red', 'Orange', 'Bright Light Orange', 'Yellow', 'Lime', 'Bright Green', 'Green', 'Dark Green', 'Dark Turquoise', 'Medium Azure', 'Blue', 'Dark Blue', 'Dark Purple', 'Bright Pink', 'Coral', 'Dark Red', 'Reddish Brown', 'Tan', 'White', 'Light Bluish Gray', 'Dark Bluish Gray', 'Black', 'Trans-Clear', 'Trans-Light Blue', 'Trans-Red'];
async function zelf(num) { // num 'vrij' = alle stenen
  if (W.nep) return meld('Zelf bouwen heeft 3D nodig. Dat werkt niet in deze browser.', 3500);
  let b = { bak: [], rest: 0 }; if (num !== 'vrij') { try { b = await laadBak(num); } catch { return meld('Deze doos gaat niet open. Kijk of je internet hebt.', 4000); } }
  // Eerder vrij gebouwd werk van deze set komt terug.
  const oud = bewaar.lees('v:' + num) || (bewaar.lees('b:' + num)?.wijze === 'opdracht' ? null : bewaar.lees('b:' + num)) || {}; vrijgave(); weg(); W.leeg();
  W.grof = false; st = { num, set: op.get(num), ...b, eindeloos: !b.bak.length, r: 0, tool: 'zet', groep: 0, vk: kleurVan('Red'), kies: null, terug: [], opnieuw: [] };
  for (const [v, k, r, x, y, z] of oud.stenen || []) if (W.vrij(v, r, x, y, z)) W.zet({ v, k, r, x, y, z }, false);
  st.kies = st.eindeloos ? { v: VRIJ[0], k: st.vk } : b.bak[0]; ondergrond(W, 0); toonScherm('vrij'); toonVrij(); beeld(); meld(st.eindeloos ? 'Alle stenen, zoveel je wilt!' : 'Bouw wat je wilt met deze doos!');
}
const gebruikt = () => { const m = new Map(); for (const s of W.stenen.values()) { const i = lid(s.v, s.k); m.set(i, (m.get(i) || 0) + 1); } return m; };
function toonVrij() { toonBak(); toonTools(); slaOp(); }
function toonBak() {
  $('kleurtjes').hidden = !st.eindeloos; const heeft = st.eindeloos ? VRIJ.map(v => ({ v, k: v === POP ? [kleurVan('Yellow'), st.vk, kleurVan('Dark Blue')] : st.vk, n: Infinity })) : st.bak, groepen = GROEPEN.filter(([, s]) => !s || heeft.some(b => s.includes(b.v[0])));
  $('groep').innerHTML = groepen.map(([t], i) => `<button data-g="${i}" aria-pressed="${st.groep === i}">${t}</button>`).join('');
  if (st.eindeloos) $('kleurtjes').innerHTML = VRIJKLEUR.map(kleurVan).map(k => `<button data-k="${k}" style="--c:${hex(k)};background:${hex(k)}" aria-label="${esc(kleurNaam(k))}" aria-pressed="${k === st.vk}"></button>`).join('');
  const soort = groepen[st.groep]?.[1], g = gebruikt(), bak = $('bak'), sc = [bak.scrollTop, bak.scrollLeft], f = document.createDocumentFragment();
  for (const b of heeft.filter(b => !soort || soort.includes(b.v[0]))) { const k = lid(b.v, b.k), over = b.n - (g.get(k) || 0), kn = document.createElement('button'); kn.stuk = b; kn.className = over < 1 ? 'op' : ''; kn.setAttribute('aria-pressed', !!st.kies && lid(st.kies.v, st.kies.k) === k); kn.append(plaat(b), naam(b.v)); if (!st.eindeloos) { const e = document.createElement('em'); e.textContent = over; kn.append(e); } f.append(kn); }
  if (st.rest && !st.groep) { const p = document.createElement('p'); p.textContent = `Er horen nog ${getal(st.rest)} bijzondere onderdelen bij, zoals stickers. Die kun je hier niet neerzetten.`; f.append(p); }
  bak.querySelectorAll('img').forEach(i => kijk.unobserve(i)); bak.replaceChildren(f); [bak.scrollTop, bak.scrollLeft] = sc;
}
const GER = { zet: 'M4 10h16v9H4zM7 10V7h3v3M14 10V7h3v3', pak: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', weg: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', draai: 'M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5', terug: 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2', opnieuw: 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h2' };
const toonTools = () => { $('gereedschap').innerHTML = [['zet', 'Bouwen'], ['pak', 'Pakken'], ['weg', 'Weg'], ['draai', 'Draai'], ['terug', 'Terug'], ['opnieuw', 'Opnieuw']].map(([a, t]) => `<button data-t="${a}" ${['zet', 'pak', 'weg'].includes(a) ? `aria-pressed="${st.tool === a}"` : ''} ${(a === 'terug' && !st.terug.length) || (a === 'opnieuw' && !st.opnieuw.length) ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="${GER[a]}"/></svg>${t}</button>`).join(''); };
function doe(erbij, eraf) { eraf.forEach(s => W.haal(s.id)); const n = erbij.map(s => W.zet(s)); st.terug.push([n, eraf]); st.opnieuw = []; klik(eraf.length && !n.length ? 0.6 : 1); toonVrij(); }
function tool(a) {
  if (a === 'draai') { st.r = (st.r + 1) % 4; if (laatste) zweef(laatste); return; }
  if (a === 'terug') { const h = st.terug.pop(); if (!h) return; h[0].forEach(s => W.haal(s.id)); h[1].forEach(s => W.zet(s, false)); st.opnieuw.push(h); klik(0.6); return toonVrij(); }
  if (a === 'opnieuw') { const h = st.opnieuw.pop(); if (!h) return; h[1].forEach(s => W.haal(s.id)); h[0].forEach(s => W.zet(s)); st.terug.push(h); klik(); return toonVrij(); }
  st.tool = a; W.toonSpook([], 0, 0, null); toonTools();
}
const doek = $('doek'); let neer = null, laatste = null;
const punt = e => W.wijs(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
function zweef(e) { laatste = e; if (scherm !== 'vrij' || st.tool !== 'zet' || !st.kies) return W.toonSpook([], 0, 0, null); const t = punt(e); W.toonSpook(st.kies.v, st.kies.k, st.r, t && W.zoekPlek(t, st.kies.v, st.r)); }
doek.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) zweef(e); }); doek.addEventListener('pointerleave', () => W?.toonSpook([], 0, 0, null)); doek.addEventListener('contextmenu', e => e.preventDefault());
doek.addEventListener('pointerdown', e => { neer = e.isPrimary ? [e.clientX, e.clientY, e.button] : null; if (W?.draai && $('eind').hidden) stopDraai(); });
doek.addEventListener('pointerup', e => {
  if (!neer || Math.hypot(e.clientX - neer[0], e.clientY - neer[1]) > 7) { neer = null; return; } const kn = neer[2]; neer = null;
  if (scherm === 'thuis') return; if (scherm === 'bouw') { if (st.dicht) return; const i = dichtbij(e.clientX, e.clientY); if (i !== undefined) { st.tip = true; ververs(); } return; }
  const t = punt(e); if (!t) return; const s = t.id && W.stenen.get(t.id);
  if (st.tool === 'weg' || kn === 2) { if (s) doe([], [s]); return; }
  if (st.tool === 'pak') { if (s) { st.r = s.r; st.kies = { v: s.v, k: s.k }; st.tool = 'zet'; if (st.eindeloos && !Array.isArray(s.k)) st.vk = s.k; doe([], [s]); } return; }
  if (!st.eindeloos) { const k = lid(st.kies.v, st.kies.k), b = st.bak.find(b => lid(b.v, b.k) === k); if ((gebruikt().get(k) || 0) >= (b?.n || 0)) return meld('Deze stenen zijn op. Kies een andere.'); }
  const p = W.zoekPlek(t, st.kies.v, st.r); if (!p.goed) return meld('Hier past deze steen niet.'); doe([{ v: st.kies.v, k: st.kies.k, r: st.r, x: p.x, y: p.y, z: p.z }], []); if (e.pointerType === 'mouse') zweef(e);
});
$('groep').onclick = e => { if (e.target.dataset.g) { st.groep = +e.target.dataset.g; $('bak').scrollTop = $('bak').scrollLeft = 0; toonBak(); } };
$('kleurtjes').onclick = e => { const k = e.target.dataset.k; if (!k) return; st.vk = +k; const x = $('kleurtjes').scrollLeft; st.kies = { v: st.kies.v, k: st.kies.v[0] === 'pop' ? [kleurVan('Yellow'), st.vk, kleurVan('Dark Blue')] : st.vk }; st.tool = 'zet'; toonBak(); toonTools(); $('kleurtjes').scrollLeft = x; };
$('bak').onclick = e => { const b = e.target.closest('button'); if (b) { st.kies = b.stuk; st.tool = 'zet'; toonBak(); toonTools(); } }; $('gereedschap').onclick = e => { const b = e.target.closest('button'); if (b) tool(b.dataset.t); };

// ---------- Opslaan ----------
function slaOp() {
  if (!st) return;
  if (st.wijze === 'opdracht') { const af = st.klaar.size === st.stappen.length; bewaar.zet('b:' + st.num, st.pad.length && !af ? { wijze: 'opdracht', soort: st.soort, klaar: st.pad } : { wijze: 'opdracht', soort: st.soort, klaar: [] }); nu.klaar = af ? [] : [...st.pad]; const l = (bewaar.lees('lijst') || []).filter(n => n !== st.num); if (st.pad.length && !af) l.unshift(st.num); bewaar.zet('lijst', l); } else { const s = [...W.stenen.values()].map(s => [s.v, s.k, s.r, s.x, s.y, s.z]); bewaar.zet('v:' + st.num, s.length ? { stenen: s } : null); }
}
addEventListener('pagehide', slaOp); addEventListener('visibilitychange', () => { if (document.hidden) slaOp(); }); setInterval(() => { if (st?.wijze === 'opdracht') slaOp(); }, 4000);

// ---------- Instellingen ----------
const netTekst = () => { const p = offline.pak;
  if (p.bezig) return `<p>De sets worden opgehaald. Je kunt ondertussen gewoon spelen, maar laat het spel open.</p><div class="meter"><i style="width:${p.klaar / Math.max(1, p.totaal) * 100}%"></i></div><p>${getal(p.klaar)} van ${getal(p.totaal)} bestanden</p><div class="rij"><button class="knop oranje klein" data-m="netstop">Stoppen</button><button class="knop groen klein" data-m="dicht">Verder spelen</button></div>`;
  const af = p.totaal && p.klaar >= p.totaal;
  return `<p>Het spel zelf werkt al zonder internet, met de sets die je hebt geopend. ${af ? 'Ook alle andere 3D-sets staan op dit apparaat.' : `${p.kleinAf ? 'Ook 200 bekende sets staan op dit apparaat. Haal de rest op als je ze allemaal wilt.' : 'Haal hier meer 3D-sets op, dan kun je ze overal bouwen. Kies zelf hoeveel.'}`}</p><p>Foto's en fotopuzzels hebben wel internet nodig. Zet het spel op je beginscherm, dan opent het als een app en blijft de download beter bewaard.</p>${p.fout ? `<p><b>${p.fout}</b></p>` : ''}<div class="rij">${af || p.kleinAf ? '' : `<button class="knop groen klein" data-m="netklein">200 sets (${p.mbklein} MB)</button>`}${af ? '' : `<button class="knop groen klein" data-m="nethaal">Alles (${p.mb} MB)</button>`}${p.klaar ? '<button class="knop oranje klein" data-m="netwis">Download wissen</button>' : ''}<button class="knop blauw klein" data-m="dicht">Terug</button></div>`; };
const toonNet = () => { const v = $('netvak'); if (v && $('venster').open) v.innerHTML = netTekst(); };
async function netVenster() { if (!offline.kan) return venster('<h2>Offline spelen</h2><p>Dat werkt niet in deze browser. Open het spel op twan2017.github.io/Brick-game/.</p><div class="rij"><button class="knop groen klein" data-m="dicht">Terug</button></div>'); if (!offline.pak.bezig) { const s = await offline.stand(echtIx).catch(() => null); if (s) Object.assign(offline.pak, s); } venster(`<h2>Offline spelen</h2><div id="netvak">${netTekst()}</div>`); }
let netKlok = 0; const netMeld = () => { if (!offline.pak.bezig) { toonNet(); if (offline.pak.gelukt) meld('Klaar! De sets staan op je apparaat.', 4000); return; } if (performance.now() - netKlok > 250) { netKlok = performance.now(); toonNet(); } };
function instellingen() {
  const n = st?.num ?? nu.num, set = op.get(n), vrij = scherm === 'vrij';
  venster(`<h2>${esc(n === 'vrij' ? 'Vrij bouwen' : set[1])}</h2>${set ? `<p><a href="https://rebrickable.com/sets/${encodeURIComponent(n)}/" target="_blank" rel="noopener">Foto en gegevens van de echte set</a>${n in echtIx ? `<br>3D-model van deze set: ${esc(echtIx[n][1])}, <a href="https://library.ldraw.org/omr" target="_blank" rel="noopener">LDraw Official Model Repository</a> (CC BY)` : ''}<br><a href="https://www.lego.com/service/building-instructions/${encodeURIComponent(n.split('-')[0])}" target="_blank" rel="noopener">Officiële handleiding zoeken bij LEGO</a></p>` : ''}${vrij ? '<label>Deelcode van je bouwwerk<textarea id="code" spellcheck="false"></textarea></label>' : ''}
  <div class="rij"><button class="knop groen klein" data-m="net">Offline spelen</button><button class="knop blauw klein" data-m="geluid">Geluid ${stil ? 'aan' : 'uit'}</button>${vrij ? '<button class="knop blauw klein" data-m="kopieer">Kopieer code</button><button class="knop blauw klein" data-m="laad">Laad code</button><button class="knop oranje klein" data-m="leeg">Alles weg</button>' : ''}${scherm === 'bouw' ? '<button class="knop oranje klein" data-m="opnieuw">Opnieuw beginnen</button>' : ''}${document.fullscreenEnabled ? '<button class="knop blauw klein" data-m="vol">Volledig scherm</button>' : ''}<button class="knop groen klein" data-m="dicht">Verder spelen</button></div>`);
  if (vrij) $('code').value = JSON.stringify([...W.stenen.values()].map(s => [s.v, s.k, s.r, s.x, s.y, s.z]));
}
function laadCode() {
  try {
    const l = JSON.parse($('code').value), heel = n => Number.isInteger(n), kl = k => heel(k) && k >= 0 && k < meta.kleuren.length, vormen = new Set([...meta.vormen, ...VRIJ].map(v => v.join()));
    if (!Array.isArray(l) || l.length > 20000 || !l.every(([v, k, r, x, y, z]) => vormen.has(v.join()) && (v[0] === 'pop' ? k.length === 3 && k.every(kl) : kl(k)) && [0, 1, 2, 3].includes(r) && [x, y, z].every(heel))) throw 0;
    st.eindeloos = true; st.kies = { v: VRIJ[0], k: st.vk }; W.leeg(); st.terug = []; st.opnieuw = []; for (const [v, k, r, x, y, z] of l) if (W.vrij(v, r, x, y, z)) W.zet({ v, k, r, x, y, z }, false); $('venster').close(); toonVrij(); beeld();
  } catch { meld('Deze code klopt niet. Plak de hele code en probeer het nog eens.', 3500); }
}
$('venster').onclick = e => {
  const m = e.target.dataset.m; if (!m) return; if (m === 'laad') return laadCode();
  if (m === 'net') { $('venster').close(); return netVenster(); } if (m === 'nethaal' || m === 'netklein') { offline.haalAlles(echtIx, netMeld, m === 'netklein'); return setTimeout(toonNet, 60); } if (m === 'netstop') { offline.pak.stop = true; return; }
  if (m === 'netwis') return offline.wisAlles().then(() => { netVenster(); });
  if (m === 'kopieer') return navigator.clipboard.writeText($('code').value).then(() => { $('venster').close(); meld('Gekopieerd!'); }, () => $('code').select());
  $('venster').close();
  if (m === 'wisaf' || m === 'wisalles') {
    bewaar.zet('af', []); if (m === 'wisalles') { for (const n of bewaar.lees('lijst') || []) bewaar.zet('b:' + n, null); bewaar.zet('lijst', []); if (nu) nu.klaar = []; }
    toonScherm('verz'); meld('Je verzameling is leeg.');
  }
  if (m === 'geluid') { stil = !stil; bewaar.zet('stil', stil); } if (m === 'vol') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  if (m === 'opnieuw') { zetAuto(false); st.klaar = new Set(); st.pad = []; W.leeg(); if (st.soort === 'foto') { bord.klaar.clear(); bord.teken(false); } $('eind').hidden = true; stopDraai(); sluitZak(); } if (m === 'leeg' && W.stenen.size) doe([], [...W.stenen.values()]);
};

// ---------- Knoppen ----------
$('start').onclick = begin; $('zelf').onclick = () => venster('<h2>Zelf bouwen</h2><div class="rij"><button class="knop groen klein" id="metset">Met deze doos</button><button class="knop blauw klein" id="metalles">Met alle stenen</button></div><div class="rij"><button class="knop oranje klein" data-m="dicht">Terug</button></div>');
$('venster').addEventListener('click', e => { if (e.target.id === 'metset') { $('venster').close(); zelf(nu.num); } if (e.target.id === 'metalles') { $('venster').close(); zelf('vrij'); } });
$('vorige').onclick = () => blader(-1); $('volgende').onclick = () => blader(1); $('links').onclick = () => { stopDraai(); naarHuis(); }; $('meer').onclick = instellingen;
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.s === scherm) return; if (b.dataset.s === 'thuis') naarHuis(); else toonScherm(b.dataset.s); };
for (const s of ['s-kast', 's-verz']) $(s).addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (b) zetNeer(b.dataset.set); });
$('s-kast').addEventListener('scroll', () => { const t = $('s-kast'); if (t.scrollTop + t.clientHeight > t.scrollHeight - 900) meerDozen(); });
const kiesBak = k => { bak = k; filter(); $('s-kast').scrollTop = 0; };
$('soorten').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.k !== bak) kiesBak(b.dataset.k); }; $('ander').onclick = () => kiesBak(elders);
let zt; $('q').oninput = () => { clearTimeout(zt); zt = setTimeout(filter, 140); }; for (const i of ['thema', 'jaar', 'orde', 'ook']) $(i).onchange = filter;
addEventListener('keydown', e => {
  if ($('venster').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (scherm === 'thuis') { if (k === 'arrowleft') blader(-1); if (k === 'arrowright') blader(1); } else if (scherm === 'vrij') { if (k === 'z') tool(e.shiftKey ? 'opnieuw' : 'terug'); if (k === 'r') tool('draai'); if (k === 'x' || k === 'delete') tool('weg'); if (k === 'b') tool('zet'); } else if (scherm === 'bouw' && k === 'z') $('undo').click();
});
addEventListener('resize', () => { if (W && (st || nu)) scherm === 'thuis' ? naarHuis() : beeld(); });

// ---------- Start ----------
try {
  const balk = $('laden').querySelector('i'); balk.style.width = '25%';
  [meta, sets, echtIx, lijkIx] = await Promise.all([haalOp('data/meta.json'), haalOp('data/sets.json'), haalOp('data/echt/index.json'), haalOp('data/lijk.json').catch(() => ({})), document.fonts?.load('40px "Lilita One"').catch(() => {})]); balk.style.width = '75%';
  for (const s of sets) if (s[0] in OFFICIEEL) s[5] = OFFICIEEL[s[0]];
  op = new Map(sets.map(s => [s[0], s]));
  for (const s of sets) { let h = 7; for (const c of s[0]) h = (h * 33 + c.charCodeAt(0)) >>> 0; s.mix = (Math.imul(h, 2654435761) >>> 0) / 4294967296 + (s[9] && s[5] >= 60 ? 0 : 1); s.zoek = `${s[0]} ${s[1]} ${meta.themas[s[3]]} ${s[4]}`.toLowerCase(); }
  const th = new Map(), dec = new Set(); for (const s of sets) { th.set(s[3], (th.get(s[3]) || 0) + 1); dec.add(Math.floor(s[2] / 10) * 10); }
  $('thema').insertAdjacentHTML('beforeend', [...th].sort((a, b) => meta.themas[a[0]].localeCompare(meta.themas[b[0]])).map(([i, n]) => `<option value="${i}">${esc(meta.themas[i])} (${n})</option>`).join(''));
  const nj = sets[0][2]; $('jaar').insertAdjacentHTML('beforeend', Array.from({ length: 6 }, (_, i) => `<option value="${nj - i + 2000}">${nj - i}</option>`).join('') + [...dec].sort((a, b) => b - a).map(d => `<option value="${d}">${d}–${d + 9}</option>`).join(''));
  try { W = new Wereld(doek, meta.kleuren); } catch (e) { console.warn('Geen 3D:', e); W = nepWereld(); doek.hidden = true; }
  // Aanraders: eerst bekende sets, daarna alles door elkaar.
  const vooraan = (l, r) => [...l.filter(n => r.some(s => s[0] === n)).map(n => op.get(n)), ...r.filter(s => !l.includes(s[0]))], mix = (a, b) => a.mix - b.mix;
  puzzels = vooraan(['75192-1', '71043-1', '10307-1', '10316-1', '76269-1', '75313-1'], sets.filter(s => s[9] && s[5] >= 150 && !kanEcht(s[0])).sort(mix));
  namaak = vooraan(['75192-1', '71043-1', '10307-1', '10316-1', '76269-1', '75313-1'], sets.filter(s => soortVan(s[0]) === 'na' && s[9] && s[5] >= 150).sort(mix));
  keuze = vooraan(['10294-1', '17101-1', '10179-1', '10256-1', '10276-1', '10214-1', '10220-1', '21318-1', '6285-1', '10240-1', '21309-1', '10252-1', '10224-1', '928-1', '21019-1', '10283-1', '6080-1', '21303-1', '75060-1', '7784-1', '21325-1', '5571-1', '10212-1', '10030-1'], sets.filter(s => s[0] in echtIx && kanEcht(s[0]) && s[9] && s[5] >= 80).sort(mix)); if (!keuze.length) { keuze = puzzels; bak = 'foto'; }
  $('soorten').querySelector('[data-k=echt] b').textContent = getal(sets.filter(s => soortVan(s[0]) === 'echt').length); $('soorten').querySelector('[data-k=na] b').textContent = getal(sets.filter(s => soortVan(s[0]) === 'na').length); $('soorten').querySelector('[data-k=foto] b').textContent = getal(sets.filter(s => s[5] > 0 && !kanEcht(s[0])).length); $('soorten').hidden = W.nep;
   W.plateau = PLATEAUS[buit.plateau] || PLATEAUS[0]; if (!KAMERS[buit.kamer]) buit.kamer = 0; kiesKamer(buit.kamer); const l = bewaar.lees('nu'); toonMagneet(); if (!W.nep) $('tabs').querySelector('[data-s=thuis] i').innerHTML = `<img alt="" src="${W.foto([{ v: ['steen', 4, 2, 3], k: kleurVan('Red'), r: 0, x: -2, y: 0, z: -1 }], 176, 150, 0)}">`; await kijkNet(); await zetNeer(op.has(l) && speelbaar(l) ? l : (keuze.find(s => speelbaar(s[0])) || namaak.find(s => speelbaar(s[0])) || keuze[0])[0]); offline.start(); if (er) meld('Je bent offline. Je ziet alleen sets die op dit apparaat staan.', 4000);
  window.brickgame = { buit, stand, echtIx, echtKlaar, W, zetNeer, zelf, toonScherm, staat: () => st, nu: () => nu, open, lidVan, bord, meta, keuze };
  balk.style.width = '100%'; document.body.classList.remove('laadt'); $('laden').hidden = true;
} catch (e) {
  console.error(e); $('laden').hidden = false; $('laden').querySelector('p').textContent = location.protocol === 'file:' ? 'Open dit spel via een webadres (zoals GitHub Pages), niet als los bestand.' : 'Het spel kon niet starten. Vernieuw de pagina. Werkt dat niet, dan ondersteunt je browser geen 3D.';
}
