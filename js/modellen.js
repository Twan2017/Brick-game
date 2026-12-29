// Eigen ontworpen bouwwerken. Elk model wordt in de kleuren van de gekozen set
// gemaakt en daarna in losse stenen verdeeld, van onder naar boven.
import { maat, vakjes } from './vormen.js?v=6';
import { MEER, VAST2, NAAM, THEMA } from './modellen2.js?v=6';

// B(rol, x, y, z, breed, hoog, diep) vult met stenen (y en hoog in stenen); rol null = weghalen.
// S(vorm, rol, x, y, z, draai) zet één bijzondere steen (y in platen).
// Rollen: 0 hoofdkleur, 1 tweede kleur, 2 accent, of een vaste kleurnaam.
const M = {
  raket: ['Raket', 'maan', (B, S) => {
    S(['rsteen', 2, 2, 3], 'zwart', 2, 0, 2);
    ['grijs', 0, 0, 1, 0, 'glas', 0, 1, 0].forEach((k, i) => S(['rsteen', 6, 6, 3], k, 0, 3 + i * 3, 0));
    S(['kegel', 6, 6, 6], 2, 0, 30, 0); S(['kegel', 2, 2, 6], 2, 2, 36, 2); S(['staaf', 1, 1, 1], 'grijs', 2, 42, 2);
    for (const [x, z, r] of [[6, 2, 1], [2, 6, 0], [-3, 2, 3], [2, -3, 2]]) { S(['schuin', 2, 3, 12], 2, x, 0, z, r); S(['rtegel', 1, 1, 1], 'geel', r === 1 ? 6 : r === 3 ? -1 : 2, 12, r === 0 ? 6 : r === 2 ? -1 : 2); }
  }],
  ruimteschip: ['Ruimteschip', 'maan', (B, S) => {
    for (const x of [0, 3]) for (const z of [1, 10]) S(['rsteen', 1, 1, 3], 'grijs', x, 0, z);
    B(0, 0, 1, 0, 4, 1, 14); B(1, 1, 1, 0, 2, 1, 14); S(['schuin', 4, 4, 3], 0, 0, 3, 14, 0);
    S(['wigl', 7, 10, 1], 0, 4, 5, 0, 2); S(['wigr', 7, 10, 1], 0, -7, 5, 0, 2);
    for (const x of [-6, 8]) { S(['steen', 2, 4, 3], 2, x, 2, 1); S(['rsteen', 2, 2, 3], 'rood', x, 6, 0); S(['kegel', 2, 2, 5], 'grijs', x, 9, 0); S(['schuin', 2, 3, 3], 2, x, 6, 2); }
    B(0, 0, 2, 0, 4, 1, 8); B('zwart', 1, 2, 0, 2, 1, 1); S(['schuin', 4, 3, 6], 'glas', 0, 6, 8, 0);
    B(1, 0, 3, 3, 4, 1, 5); S(['schuin', 1, 4, 9], 2, 0, 9, -1, 0); S(['schuin', 1, 4, 9], 2, 3, 9, -1, 0); S(['schotel', 2, 2, 1], 'grijs', 1, 12, 5);
  }],
  maanlander: ['Maanlander', 'maan', (B, S) => {
    for (const [x, z] of [[-2, 3], [8, 3], [3, -2], [3, 8]]) { S(['rplaat', 2, 2, 1], 'grijs', x, 0, z); S(['rsteen', 1, 1, 6], 'grijs', x + (x === 8 ? 0 : x === -2 ? 1 : 0), 1, z + (z === 8 ? 0 : z === -2 ? 1 : 0)); }
    S(['kegel', 4, 4, 5], 'zwart', 2, 1, 2); S(['rsteen', 8, 8, 3], 2, 0, 6, 0); S(['rsteen', 8, 8, 3], 2, 0, 9, 0); S(['rplaat', 8, 8, 1], 1, 0, 12, 0);
    S(['rsteen', 6, 6, 3], 0, 1, 13, 1); S(['rsteen', 6, 6, 3], 'glas', 1, 16, 1); S(['rsteen', 6, 6, 3], 0, 1, 19, 1); S(['kegel', 4, 4, 3], 1, 2, 22, 2); S(['schotel', 4, 4, 2], 'grijs', 2, 26, 2); S(['rsteen', 1, 1, 1], 'zwart', 3, 25, 3);
    S(['hek', 2, 1, 6], 'wit', 6, 0, 8); S(['pop', 2, 1, 10], ['geel', 'wit', 'wit'], 11, 0, 7);
    S(['rsteen', 1, 1, 12], 'grijs', -4, 0, 8); S(['steen', 3, 1, 5], 'rood', -3, 7, 8);
  }],
  auto: ['Raceauto', 'gras', (B, S) => {
    B(0, 0, 1, 0, 15, 2, 6); B(1, 0, 2, 2, 15, 1, 2); B('grijs', 14, 1, 0, 1, 1, 6); B('grijs', 0, 1, 0, 1, 1, 6);
    B('geel', 14, 2, 0, 1, 1, 1); B('geel', 14, 2, 5, 1, 1, 1); B('rood', 0, 2, 0, 1, 1, 1); B('rood', 0, 2, 5, 1, 1, 1);
    for (const x of [2, 10]) for (const z of [0, 5]) S(['rad', 1, 3, 6], 'zwart', x, 0, z, 1);
    B(0, 5, 3, 0, 4, 1, 6); B('glas', 6, 3, 0, 2, 1, 1); B('glas', 6, 3, 5, 2, 1, 1); S(['schuin', 6, 2, 3], 'glas', 9, 9, 0, 1); S(['schuin', 6, 2, 3], 'glas', 3, 9, 0, 3);
    S(['tegel', 6, 4, 1], 0, 5, 12, 0, 1); S(['springer', 2, 1, 1], 1, 13, 9, 2, 1);
    B(2, 0, 3, 1, 1, 1, 1); B(2, 0, 3, 4, 1, 1, 1); S(['tegel', 8, 2, 1], 2, -1, 12, -1, 1);
  }],
  brandweer: ['Vrachtwagen', 'gras', (B, S) => {
    B('grijs', 0, 1, 0, 18, 1, 6); for (const x of [2, 6, 13]) for (const z of [0, 5]) S(['rad', 1, 3, 6], 'zwart', x, 0, z, 1);
    B(0, 12, 2, 0, 6, 3, 6); B('glas', 17, 3, 0, 1, 1, 6); B('glas', 14, 3, 0, 2, 1, 1); B('glas', 14, 3, 5, 2, 1, 1); B('geel', 17, 2, 0, 1, 1, 1); B('geel', 17, 2, 5, 1, 1, 1);
    B(0, 0, 2, 0, 11, 3, 6); B(1, 0, 3, 0, 11, 1, 6); S(['rsteen', 1, 1, 3], 'blauwglas', 14, 15, 1); S(['rsteen', 1, 1, 3], 'blauwglas', 14, 15, 4);
    S(['plaat', 4, 4, 1], 'grijs', 0, 15, 1); S(['hek', 14, 1, 3], 'wit', 0, 16, 2); S(['hek', 14, 1, 3], 'wit', 0, 16, 3);
  }],
  trein: ['Stoomtrein', 'gras', (B, S) => {
    for (let x = -10; x < 16; x += 2) S(['tegel', 6, 1, 1], 'bruin', x, 0, 0, 1);
    B('zwart', 0, 1, 1, 14, 1, 4); for (const x of [0, 3, 6, 10]) for (const z of [0, 5]) S(['rad', 1, 3, 6], 2, x, 1, z, 1);
    B(0, 5, 2, 1, 9, 2, 4); B(1, 7, 2, 1, 1, 2, 4); B(1, 11, 2, 1, 1, 2, 4); S(['rsteen', 2, 2, 6], 'zwart', 11, 12, 2); S(['rsteen', 4, 4, 2], 'zwart', 10, 18, 1); S(['kegel', 2, 2, 3], 'geel', 8, 12, 2);
    B(0, 0, 2, 0, 5, 1, 6); for (const [x, z] of [[0, 0], [4, 0], [0, 5], [4, 5]]) B(0, x, 3, z, 1, 2, 1); B('glas', 4, 3, 1, 1, 2, 4); S(['plaat', 8, 7, 1], 1, -1, 15, -1);
    S(['schuin', 4, 2, 3], 'grijs', 14, 3, 1, 1); S(['rtegel', 1, 1, 1], 'geel', 13, 12, 1);
    B('zwart', -9, 1, 1, 7, 1, 4); for (const x of [-9, -5]) for (const z of [0, 5]) S(['rad', 1, 3, 6], 2, x, 1, z, 1);
    B(1, -9, 2, 0, 7, 2, 6); B(null, -8, 3, 1, 5, 1, 4); for (let i = 0; i < 8; i++) S(['rsteen', 1, 1, 3], ['rood', 'geel', 'groen'][i % 3], -8 + i % 4, 9, 1 + (i >> 2) * 2); B('grijs', -2, 1, 2, 2, 1, 2);
  }],
  vliegtuig: ['Vliegtuig', 'gras', (B, S) => {
    for (const z of [-1, 3]) S(['rad', 1, 3, 6], 'zwart', 10, 0, z, 1); S(['rad', 1, 2, 5], 'zwart', 1, 0, 1, 1);
    B(0, 0, 2, 0, 15, 2, 3); B(1, 3, 2, 0, 10, 1, 3); B(null, 0, 2, 0, 2, 1, 3); S(['plaat', 21, 5, 1], 0, 7, 12, -9, 1); B('glas', 12, 3, 0, 2, 1, 3);
    S(['schuin', 3, 2, 3], 'glas', 12, 13, 0, 1); B(0, 8, 0, 0, 0, 0, 0); S(['plaat', 3, 4, 1], 1, 8, 13, 0);
    for (const z of [-9, 11]) S(['tegel', 4, 1, 1], 2, 7, 13, z);
    S(['plaat', 9, 3, 1], 0, 0, 12, -3, 1); S(['schuin', 1, 4, 9], 2, 0, 13, 1, 1);
    S(['rsteen', 2, 2, 3], 'grijs', 15, 7, 0, 0); S(['steen', 1, 9, 1], 'zwart', 17, 8, -3);
  }],
  helikopter: ['Helikopter', 'gras', (B, S) => {
    for (const z of [0, 5]) { S(['tegel', 10, 1, 1], 'grijs', 2, 0, z); for (const x of [4, 9]) S(['rsteen', 1, 1, 2], 'grijs', x, 1, z); }
    B(0, 2, 1, 0, 10, 1, 6); B(0, 3, 2, 0, 5, 3, 6); B('glas', 8, 2, 0, 3, 2, 6); S(['schuin', 6, 3, 3], 'glas', 8, 12, 0, 1); S(['schuin', 6, 1, 6], 'glas', 11, 6, 0, 1);
    B(1, 3, 3, 0, 5, 1, 1); B(1, 3, 3, 5, 5, 1, 1); B(0, -7, 3, 2, 10, 1, 2); S(['schuin', 1, 3, 9], 2, -7, 12, 2, 1); S(['plaat', 6, 2, 1], 1, -7, 8, 0, 1);
    S(['rsteen', 2, 2, 4], 'grijs', 5, 15, 2); S(['tegel', 20, 2, 1], 'zwart', -4, 19, 2); S(['tegel', 20, 2, 1], 'zwart', 5, 20, -7, 1); S(['rtegel', 2, 2, 1], 2, 5, 21, 2);
  }],
  boot: ['Zeilboot', 'strand', (B, S) => {
    B(0, 2, 0, 1, 11, 1, 4); B(0, 1, 1, 0, 13, 1, 6); B(1, 0, 2, 0, 14, 1, 6); B(null, 1, 2, 1, 12, 1, 4);
    S(['schuin', 4, 3, 3], 0, 13, 0, 1, 1); S(['oschuin', 4, 3, 3], 0, 14, 3, 1, 1); S(['schuin', 6, 3, 3], 1, 14, 6, 0, 1);
    S(['tegel', 12, 4, 1], 'beige', 1, 6, 1); B('wit', 1, 3, 1, 4, 2, 4); B('glas', 4, 3, 2, 1, 1, 2); B('glas', 2, 3, 4, 2, 1, 1); S(['tegel', 5, 5, 1], 2, 1, 15, 1);
    S(['rsteen', 1, 1, 48], 'bruin', 8, 7, 2); for (let i = 0; i < 9; i++) S(['steen', Math.max(1, 6 - (i * 2 / 3 | 0)), 1, 3], i % 3 === 1 ? 2 : 'wit', 9, 15 + i * 3, 2);
    for (let i = 0; i < 6; i++) S(['steen', 4 - (i * 2 / 3 | 0), 1, 3], i % 3 === 1 ? 2 : 'wit', 4 + (i * 2 / 3 | 0), 24 + i * 3, 2); S(['steen', 3, 1, 3], 'rood', 9, 48, 2);
    S(['pop', 2, 1, 10], ['geel', 2, 'blauw'], 11, 7, 3);
  }],
  huis: ['Huis', 'gras', (B, S) => {
    S(['plaat', 16, 14, 1], 'groen', -2, 0, -2); const o = 1;
    const W = (k, x, y, z, w, d) => S(['steen', w, d, 3], k, x, y, z);
    for (let l = 0; l < 5; l++) {
      const y = o + l * 3, k = l === 0 ? 'grijs' : 0;
      W(k, 0, y, 0, 6, 1); W(k, 6, y, 0, 6, 1); for (const x of [0, 11]) { if (l === 2 || l === 3) { W(k, x, y, 1, 1, 2); W(k, x, y, 6, 1, 1); } else { W(k, x, y, 1, 1, 3); W(k, x, y, 4, 1, 3); } }
      if (l === 4) { W(1, 0, y, 7, 6, 1); W(1, 6, y, 7, 6, 1); } else if (l < 2) { W(k, 0, y, 7, 4, 1); W(k, 6, y, 7, 6, 1); } else { W(k, 0, y, 7, 1, 1); W(k, 3, y, 7, 1, 1); W(k, 6, y, 7, 1, 1); W(k, 10, y, 7, 2, 1); }
    }
    S(['deur', 2, 1, 12], 2, 4, o, 7); S(['raam', 2, 1, 6], 'wit', 1, o + 6, 7); S(['raam', 3, 1, 6], 'wit', 7, o + 6, 7); for (const x of [0, 11]) S(['raam', 3, 1, 6], 'wit', x, o + 6, 3, 1);
    for (let i = 0; i < 3; i++) { const y = 16 + i * 3; S(['schuin', 6, 2, 3], 2, 0, y, 6 - i); S(['schuin', 6, 2, 3], 2, 6, y, 6 - i); S(['schuin', 6, 2, 3], 2, 0, y, i, 2); S(['schuin', 6, 2, 3], 2, 6, y, i, 2); if (i < 2) for (const x of [0, 11]) W(0, x, y, 2 + i, 1, 4 - 2 * i); }
    S(['nok', 6, 2, 3], 2, 0, 25, 3); S(['nok', 6, 2, 3], 2, 6, 25, 3); for (let i = 0; i < 3; i++) if (i) S(['steen', 2, 1, 3], 'bruin', 8, 25 + i * 3, 3);
    S(['rsteen', 1, 1, 6], 'bruin', 12, 1, 10); S(['rsteen', 3, 3, 6], 'groen', 11, 7, 9); S(['rsteen', 2, 2, 3], 'groen', 11, 13, 9); S(['tegel', 2, 4, 1], 'beige', 4, 1, 8);
    for (const [x, k] of [[0, 'rood'], [1, 'geel'], [2, 'wit'], [7, 'geel'], [8, 'rood'], [9, 'wit']]) S(['bloem', 1, 1, 1], k, x, 1, 9); S(['pop', 2, 1, 10], ['geel', 2, 'blauw'], 7, 1, 10);
  }],
  kasteel: ['Kasteel', 'gras', (B, S) => {
    const T = 11, tor = (x, z) => { B(0, x, 0, z, 4, 6, 4); B(1, x, 5, z, 4, 1, 4); for (const [a, b] of [[0, 0], [3, 0], [0, 3], [3, 3]]) B(0, x + a, 6, z + b, 1, 1, 1); S(['kegel', 2, 2, 6], 2, x + 1, 18, z + 1); };
    B(0, 3, 0, 1, 9, 4, 2); B(0, 1, 0, 3, 2, 4, 9); B(0, 12, 0, 3, 2, 4, 9); B(0, 3, 0, 12, 9, 4, 2); B(null, 6, 0, 12, 3, 3, 2);
    for (let i = 4; i < 11; i += 2) { B(0, i, 4, 13, 1, 1, 1); B(0, i, 4, 1, 1, 1, 1); B(0, 1, 4, i, 1, 1, 1); B(0, 13, 4, i, 1, 1, 1); }
    tor(0, 0); tor(T, 0); tor(0, T); tor(T, T); S(['hek', 3, 1, 9], 'zwart', 6, 0, 13);
    B(0, 5, 0, 4, 5, 7, 5); B('glas', 7, 5, 8, 1, 1, 1); S(['nok', 5, 5, 6], 2, 5, 21, 4); S(['tegel', 3, 3, 1], 'bruin', 6, 0, 15);
    S(['pop', 2, 1, 10], ['geel', 2, 'grijs'], 3, 0, 16); S(['pop', 2, 1, 10], ['geel', 1, 'zwart'], 10, 0, 16);
  }],
  robot: ['Robot', 'gras', (B, S) => {
    for (const x of [0, 4]) { B('grijs', x, 0, 0, 3, 1, 5); B(0, x, 1, 1, 3, 3, 3); B(2, x, 2, 1, 3, 1, 3); } B('grijs', 0, 4, 1, 7, 1, 3);
    B(0, -1, 5, 0, 9, 5, 5); B(1, 1, 6, 4, 5, 3, 1); B('rood', 2, 8, 4, 1, 1, 1); B('geel', 3, 8, 4, 1, 1, 1); B('groen', 4, 8, 4, 1, 1, 1); B('zwart', 2, 6, 4, 3, 1, 1);
    for (const x of [-3, 8]) { B(2, x, 8, 1, 2, 2, 3); B('grijs', x, 5, 1, 2, 3, 3); B(0, x, 4, 1, 2, 1, 5); }
    S(['rsteen', 2, 2, 3], 'grijs', 2, 30, 1); B(0, 0, 11, 0, 7, 4, 5); for (const x of [1, 5]) B('blauwglas', x, 13, 4, 1, 1, 1); B('wit', 2, 12, 4, 3, 1, 1);
    for (const x of [-1, 7]) B(2, x, 12, 1, 1, 2, 2); S(['rsteen', 1, 1, 3], 'grijs', 3, 45, 2); S(['kegel', 1, 1, 3], 'rood', 3, 48, 2);
  }],
  dino: ['Dinosaurus', 'gras', (B, S) => {
    for (const [x, z] of [[4, 0], [4, 4], [10, 0], [10, 4]]) { B(0, x, 0, z, 2, 3, 2); S(['tegel', 2, 1, 1], 'wit', x + 2, 0, z, 1); }
    B(0, 3, 3, 0, 10, 3, 6); B(1, 4, 3, 1, 8, 1, 4); B(0, 4, 6, 1, 8, 1, 4); B(0, 0, 4, 1, 3, 2, 4); B(0, -3, 4, 2, 3, 1, 2); B(0, -6, 3, 2, 4, 1, 2);
    B(0, 12, 5, 1, 3, 3, 4); B(0, 13, 7, 1, 3, 3, 4); B(0, 13, 10, 0, 7, 2, 6); B(0, 13, 12, 0, 4, 1, 6); B('wit', 15, 12, 0, 1, 1, 1); B('wit', 15, 12, 5, 1, 1, 1); B('zwart', 16, 12, 0, 1, 1, 1); B('zwart', 16, 12, 5, 1, 1, 1); B(1, 17, 10, 0, 3, 1, 6);
    for (const [x, y] of [[-3, 15], [0, 18], [5, 21], [8, 21], [13, 39]]) S(['kegel', 2, 2, 4], 2, x, y, 2);
    S(['bloem', 1, 1, 1], 'rood', 17, 0, 7); S(['bloem', 1, 1, 1], 'geel', 1, 0, 7); S(['blad', 4, 3, 1], 'groen', 14, 0, -3);
  }],
  hond: ['Hond', 'gras', (B, S) => {
    for (const x of [0, 4]) for (const z of [0, 7]) { B(0, x, 0, z, 2, 3, 2); B(1, x, 0, z, 2, 1, 2); }
    B(0, 0, 3, 0, 6, 3, 10); B(1, 1, 3, 9, 4, 2, 1); B(1, 0, 4, 3, 6, 2, 3); B(2, 0, 6, 7, 6, 1, 3); S(['rtegel', 1, 1, 1], 'geel', 2, 18, 10);
    B(0, -1, 7, 6, 8, 5, 6); B(1, 1, 7, 12, 4, 2, 2); B('zwart', 2, 8, 13, 2, 1, 1); B('rood', 2, 7, 13, 2, 1, 1); for (const x of [0, 5]) B('zwart', x, 10, 11, 1, 1, 1);
    B(1, -1, 10, 11, 1, 2, 1); for (const x of [-2, 7]) B(1, x, 8, 7, 1, 4, 3); B(0, 2, 5, -2, 2, 1, 2); B(1, 2, 6, -2, 2, 2, 1);
  }],
  bloemen: ['Bloemen', 'gras', (B, S) => {
    S(['rsteen', 6, 6, 3], 1, 1, 0, 1); S(['rsteen', 7, 7, 3], 1, 0, 3, 0); S(['rsteen', 7, 7, 3], 2, 0, 6, 0); S(['rplaat', 6, 6, 1], 'bruin', 1, 9, 1);
    for (const [x, z, h, k] of [[3, 2, 27, 'roze'], [1, 5, 18, 2], [6, 4, 15, 'geel']]) {
      for (let i = 0; i < h / 3; i++) S(['rsteen', 1, 1, 3], 'groen', x, 10 + i * 3, z); const y = 10 + h;
      S(['plaat', 3, 1, 1], k, x - 1, y, z - 2); S(['plaat', 5, 3, 1], k, x - 2, y, z - 1); S(['plaat', 3, 1, 1], k, x - 1, y, z + 2);
      S(['rplaat', 3, 3, 1], k, x - 1, y + 1, z - 1); S(['rsteen', 1, 1, 2], k === 'geel' ? 'bruin' : 'geel', x, y + 2, z);
    }
    S(['blad', 3, 3, 1], 'groen', 4, 16, 1); S(['blad', 3, 3, 1], 'groen', -1, 13, 2); S(['blad', 3, 3, 1], 'groen', 2, 10, 4);
  }],
};
Object.assign(M, MEER);
export const SOORTEN = Object.keys(M);
export const modelNaam = s => M[s][0];
export const wereldVan = s => M[s]?.[1] ?? 'gras';

// Welk bouwwerk past bij de set? Eerst de naam, dan het thema. Past er niets, dan een emmer stenen.
const regels = (l, begin) => l.map(([s, r]) => [s, new RegExp((begin ? '(?:' : '\\b(?:') + r + ')')]);
const RN = regels(NAAM, true), RT = regels(THEMA, false);
const SPUL = /^gear|^books/; // tassen, kleding en boeken gaan eerst op soort spullen, niet op de afbeelding erop
const VOORWERP = new Set(['klok', 'potlood', 'mok', 'tas', 'schoen', 'shirt', 'boek', 'figuur', 'camera', 'spelcomputer', 'schilderij', 'steen']);
export function passend(naam, thema, pop = false) { // pop = doosje met alleen een poppetje
  const n = naam.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), t = thema.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), spul = SPUL.test(t), uit = [];
  const erbij = s => { if (!uit.includes(s)) uit.push(s); };
  if (spul) { for (const [s, r] of RN) if (VOORWERP.has(s) && s !== 'figuur' && r.test(n)) { erbij(s); break; } for (const [s, r] of RT) if (r.test(t)) { erbij(s); break; } }
  for (const [s, r] of RN) if (r.test(n)) erbij(s); if (pop && !spul) erbij('figuur'); for (const [s, r] of RT) if (r.test(t)) erbij(s); erbij('emmer');
  return [...uit, ...SOORTEN.filter(s => !uit.includes(s))];
}

const VAST = { ...VAST2, roze: 'Bright Pink', zwart: 'Black', wit: 'White', grijs: 'Light Bluish Gray', geel: 'Yellow', rood: 'Red', blauw: 'Blue', groen: 'Bright Green', bruin: 'Reddish Brown', beige: 'Tan', glas: 'Trans-Light Blue', blauwglas: 'Trans-Dark Blue' };
// Drie duidelijk verschillende kleuren uit de set, aangevuld als de set weinig kleur heeft.
export function palet(top, kleuren) {
  const rgb = i => [0, 2, 4].map(a => parseInt(kleuren[i][1].slice(a, a + 2), 16) / 255), uit = [];
  const fel = i => { const c = rgb(i); return Math.max(...c) - Math.min(...c); };
  const ver = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const ix = n => kleuren.findIndex(k => k[0] === n), dicht = top.filter(i => !kleuren[i][2]);
  const eerst = dicht.slice().sort((a, b) => (fel(b) > 0.3) - (fel(a) > 0.3));
  for (const i of [...eerst, ...['White', 'Red', 'Blue', 'Yellow'].map(ix)]) if (uit.length < 3 && uit.every(j => ver(i, j) > 0.42)) uit.push(i);
  return uit;
}

const MATEN = [[8, 2], [6, 2], [4, 2], [8, 1], [3, 2], [6, 1], [2, 2], [4, 1], [3, 1], [2, 1], [1, 1]];
const plaatK = (x, z) => (x + 512) * 2048 + z + 512; // sleutel van een vakje in één laag
const PLAT = new Set(['steen', 'plaat', 'tegel', 'springer']), BREED = new Set(['schuin', 'kaas', 'nok', 'oschuin', 'bol']);
const LOSJES = new Set(['pop', 'bloem', 'blad']); // houden altijd hun echte grootte

// Het ontwerp als blokjes (cel) plus bijzondere stenen (los), zonder overlap.
function ontwerp(soort, kl) {
  const cel = new Map(), los = [], alle = [], K = (x, y, z) => x + ',' + y + ',' + z, bezet = new Set();
  M[soort][2]((r, x, y, z, w, h, d) => { for (let b = y; b < y + h; b++) for (let c = z; c < z + d; c++) for (let a = x; a < x + w; a++) r === null ? cel.delete(K(a, b, c)) : cel.set(K(a, b, c), kl(r)); },
    (v, k, x, y, z, r = 0) => alle.push({ v, k: kl(k), x, y, z, r }));
  for (const s of alle) { // bijzondere stenen gaan voor
    const v = vakjes(s.v, s.r), c = v.map(([a, b, d]) => K(s.x + a, s.y + b, s.z + d)); if (c.some(q => bezet.has(q))) continue;
    c.forEach(q => bezet.add(q)); for (const [a, b, d] of v) cel.delete(K(s.x + a, Math.floor((s.y + b) / 3), s.z + d)); los.push(s);
  }
  return { cel: [...cel].map(([q, k]) => [...q.split(',').map(Number), k]), los };
}

// Legt één laag vol met zo groot mogelijke stenen; de naden verspringen per laag.
function legLaag(uit, over, y, h, soort, om) {
  const rij = [...over.keys()].sort((a, b) => a % 2048 - b % 2048 || a - b);
  for (const q of rij) {
    const k = over.get(q); if (k === undefined) continue; let beste = null;
    zoek: for (const [w, d] of MATEN) for (const r of om ? [1, 0] : [0, 1]) {
      const mw = r ? d : w, md = r ? w : d; let past = true;
      for (let b = 0; b < md && past; b++) for (let a = 0; a < mw; a++) if (over.get(q + a * 2048 + b) !== k) { past = false; break; }
      if (past) { beste = { w, d, r, mw, md }; break zoek; }
    }
    for (let b = 0; b < beste.md; b++) for (let a = 0; a < beste.mw; a++) over.delete(q + a * 2048 + b);
    uit.push({ v: [soort, beste.w, beste.d, h], k, r: beste.r, x: Math.floor(q / 2048) - 512, y, z: q % 2048 - 512 });
  }
}
function legBlokken(uit, cellen) { // [x, y in stenen, z, kleur]
  const lagen = new Map(); for (const [x, y, z, k] of cellen) { if (!lagen.has(y)) lagen.set(y, new Map()); lagen.get(y).set(plaatK(x, z), k); }
  for (const [y, l] of lagen) legLaag(uit, l, y * 3, 3, 'steen', y % 2);
}
function legVorm(uit, s, h, vol, tegel) { // een blok of ronde vorm van h platen hoog, laag voor laag
  for (let y = 0, n = 0; y < h; n++) {
    const dik = h - y >= 3 ? 3 : 1, l = new Map(); for (const [a, b] of vol(y + dik / 2)) l.set(plaatK(s.x + a, s.z + b), s.k);
    legLaag(uit, l, s.y + y, dik, dik === 3 ? 'steen' : tegel && y === h - 1 ? 'tegel' : 'plaat', n % 2); y += dik;
  }
}

// Hetzelfde ontwerp, k keer zo groot.
function vergroot({ cel, los }, k, fijn) {
  const uit = [], groot = [];
  for (const [x, y, z, c] of cel) for (let b = 0; b < k; b++) for (let d = 0; d < k; d++) for (let a = 0; a < k; a++) groot.push([x * k + a, y * k + b, z * k + d, c]);
  legBlokken(uit, groot);
  for (const o of los) {
    const [t, w, d, h] = o.v, s = { ...o, x: o.x * k, y: o.y * k, z: o.z * k };
    if (k === 1 && !(fijn && ['rsteen', 'rplaat', 'kegel', 'schotel'].includes(t) && w > 2)) { uit.push(s); continue; }
    if (LOSJES.has(t)) { const [mw, md] = maat(o.v, o.r); uit.push({ ...s, x: s.x + Math.floor(mw * (k - 1) / 2), z: s.z + Math.floor(md * (k - 1) / 2) }); continue; }
    const [mw, md] = maat([t, w * k, d * k, h * k], o.r);
    if (PLAT.has(t)) { legVorm(uit, s, h * k, () => { const l = []; for (let b = 0; b < md; b++) for (let a = 0; a < mw; a++) l.push([a, b]); return l; }, t === 'tegel'); continue; }
    if (['rsteen', 'rplaat', 'kegel', 'schotel'].includes(t)) {
      const D = w * k, H = h * k;
      if (!fijn && D <= 4 && t[0] === 'r') { for (let y = 0; y < H;) { const q = H - y >= 3 ? 3 : 1; uit.push({ ...s, v: [q === 3 ? 'rsteen' : 'rplaat', D, D, q], y: s.y + y }); y += q; } continue; }
      if (!fijn && D <= 6 && t[0] !== 'r') { uit.push({ ...s, v: [t, D, D, H] }); continue; }
      const top = t === 'kegel' ? Math.max(0.42, w / 2 - 0.6) * k : t === 'schotel' ? D / 2 : D / 2, voet = t === 'schotel' ? D * 0.2 : D / 2;
      legVorm(uit, s, H, y => { const R = voet + (top - voet) * (y / H), l = []; for (let b = 0; b < D; b++) for (let a = 0; a < D; a++) if (Math.hypot(a + 0.5 - D / 2, b + 0.5 - D / 2) <= Math.max(R, 0.75)) l.push([a, b]); return l; }); continue;
    }
    if (BREED.has(t)) { for (let a = 0; a < w * k; a += 4) { const b = Math.min(4, w * k - a); uit.push({ ...s, v: [t, b, d * k, h * k], x: s.x + (o.r % 2 ? 0 : a), z: s.z + (o.r % 2 ? a : 0) }); } continue; }
    if (t.startsWith('wig')) { for (let b = 0; b < h * k; b++) uit.push({ ...s, v: [t, w * k, d * k, 1], y: s.y + b }); continue; }
    uit.push({ ...s, v: [t, w * k, d * k, h * k] });
  }
  return uit;
}

// Hetzelfde ontwerp, f keer zo klein: voor sets met weinig stenen.
function verklein({ cel, los }, f) {
  const vol = new Map(), K = (x, y, z) => x + ',' + y + ',' + z, zet = (x, y, z, k) => { const q = K(Math.floor(x / f), Math.floor(y / f), Math.floor(z / f)); if (!vol.has(q)) vol.set(q, new Map()); const m = vol.get(q); m.set(k, (m.get(k) || 0) + 1); }, wiel = [];
  for (const [x, y, z, k] of cel) zet(x + 0.5, y + 0.5, z + 0.5, k);
  for (const s of los) {
    if (LOSJES.has(s.v[0])) continue; if (s.v[0] === 'rad' && f < 3.2) { wiel.push(s); continue; }
    const gezien = new Set(); for (const [a, b, c] of vakjes(s.v, s.r)) { const q = K(s.x + a, Math.floor((s.y + b) / 3), s.z + c); if (!gezien.has(q)) { gezien.add(q); zet(s.x + a + 0.5, Math.floor((s.y + b) / 3) + 0.5, s.z + c + 0.5, s.k); } }
  }
  const cellen = new Map(), uit = [], grens = Math.min(f ** 3 * 0.34, f * 0.65);
  for (const [q, m] of vol) { let n = 0, b = 0, k; for (const [kk, c] of m) { n += c; if (c > b) { b = c; k = kk; } } if (n >= grens || f < 1.4) cellen.set(q, k); }
  const bezet = new Set();
  for (const s of wiel) {
    const [mw, md] = maat(s.v, s.r), d = Math.max(1, Math.round(s.v[2] / f)), h = Math.round(d * 2.5), v = ['rad', 1, d, h], [nw, nd] = maat(v, s.r), x = Math.round((s.x + mw / 2) / f - nw / 2), z = Math.round((s.z + md / 2) / f - nd / 2), y = Math.floor(s.y / 3 / f) * 3;
    const c = vakjes(v, s.r).map(([a, b, e]) => K(x + a, Math.floor((y + b) / 3), z + e)); if (c.some(q => bezet.has(q))) continue; c.forEach(q => { bezet.add(q); cellen.delete(q); }); uit.push({ v, k: s.k, r: s.r, x, y, z });
  }
  // Alleen het grootste aaneengesloten deel blijft: geen zwevende stukjes.
  const vrij = new Set(cellen.keys()); let grootste = new Set();
  for (const s of vrij) {
    if (!vrij.has(s)) continue; const deel = new Set([s]), rij = [s]; vrij.delete(s);
    while (rij.length) { const [x, y, z] = rij.pop().split(',').map(Number); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const q = K(x + a, y + b, z + c); if (vrij.has(q)) { vrij.delete(q); deel.add(q); rij.push(q); } } }
    if (deel.size > grootste.size) grootste = deel;
  }
  for (const q of [...cellen.keys()]) if (!grootste.has(q)) cellen.delete(q);
  legBlokken(uit, [...cellen].map(([q, k]) => [...q.split(',').map(Number), k])); return uit;
}

// Hakt stenen in kleinere stenen tot het er precies N zijn.
function precies(uit, N, glas) {
  let zaad = 17; const kies = n => { zaad = (zaad * 16807) % 2147483647; return zaad % n; };
  const kan = s => PLAT.has(s.v[0]) ? s.v[1] * s.v[2] > 1 : BREED.has(s.v[0]) && s.v[1] > 1 && !glas(s.k), l = uit.filter(kan), hoog = [], klaar = uit.filter(s => !kan(s)); klaar.forEach(s => { if ((s.v[0] === 'steen' || s.v[0] === 'rsteen') && s.v[3] === 3) hoog.push(s); });
  let n = uit.length;
  while (n < N && l.length) {
    let i = kies(l.length); for (let t = 0; t < 2; t++) { const j = kies(l.length); if (l[j].v[1] * l[j].v[2] > l[i].v[1] * l[i].v[2]) i = j; }
    const s = l[i]; l[i] = l[l.length - 1]; l.pop(); const [t, w, d, h] = s.v, langs = w > 1 && (w >= d || BREED.has(t)), m = langs ? w : d, a = m > 2 && m % 2 === 0 && m % 4 ? m / 2 + 1 : Math.ceil(m / 2), opX = langs === (s.r % 2 === 0);
    for (const [van, len] of [[0, a], [a, m - a]]) {
      let v = langs ? [t, len, d, h] : [t, w, len, h], r = s.r; if (PLAT.has(t) && v[1] < v[2]) { v = [t, v[2], v[1], h]; r = (r + 1) % 2; }
      const q = { ...s, v, r, x: s.x + (opX ? van : 0), z: s.z + (opX ? 0 : van) }; if (kan(q)) l.push(q); else { klaar.push(q); if (t === 'steen' && h === 3) hoog.push(q); }
    }
    n++;
  }
  const weg = new Set(); // zelfs 1x1 is nog te weinig: maak er platen van
  while (n < N && hoog.length) { const s = hoog.pop(); weg.add(s); const [t, w, d] = s.v, pl = t === 'steen' ? 'plaat' : 'rplaat'; klaar.push({ ...s, v: [pl, w, d, 1] }); if (N - n >= 2) { klaar.push({ ...s, v: [pl, w, d, 1], y: s.y + 1 }, { ...s, v: [pl, w, d, 1], y: s.y + 2 }); n += 2; } else { klaar.push({ ...s, v: [t, w, d, 2], y: s.y + 1 }); n++; } }
  return [...l, ...klaar.filter(s => !weg.has(s))];
}

// N = het echte aantal stenen van de set; zonder N krijg je de korte versie.
export function maakModel(soort, pal, kleuren, bak = [], N = 0) {
  const kl = r => (Array.isArray(r) ? r.map(kl) : typeof r === 'number' ? pal[r] : kleuren.findIndex(k => k[0] === VAST[r]));
  const o = ontwerp(soort, kl), glas = k => kleuren[k]?.[2]; let uit = vergroot(o, 1);
  if (N && N < uit.length) {
    let klaar = null; const groot = uit;
    for (let f = 1.25; f < 30 && !klaar; f += 0.25) { const g = verklein(o, f); if (g.length && g.length <= N) { const p = precies(g, N, glas); if (p.length === N) klaar = p; } }
    uit = klaar || groot.slice(0, N);
  } else if (N) { // de grootste uitvoering die nog in N stenen past, met wat ruimte voor kleine steentjes
    const past = [uit]; for (const [k, fijn] of [[1, true], [2], [2, true], [3], [4], [5], [6], [7], [8], [9], [10], [11], [12]]) { const g = vergroot(o, k, fijn); if (g.length * (past.length > 1 ? 1.12 : 1) > N) { if (k > 1 && !fijn) { if (g.length <= N) past.push(g); break; } continue; } past.push(g); }
    let i = past.length - 1; if (past.length === 2 && precies(uit, N, glas).length === N) i = 0; // liever echte ronde stenen
    uit = precies(past[i], N, glas);
    // Past het nog niet precies, dan ronde delen uit gewone stenen maken.
    for (let f = 1; uit.length !== N && f < 4; f += 0.25) { const g = verklein(o, f); if (g.length <= N) uit = precies(g, N, glas); }
  }
  const voorraad = new Map(bak.map(b => [b.v.join() + '|' + b.k, b.n]));
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9;
  for (const s of uit) {
    const q = s.v.join() + '|' + s.k, n = voorraad.get(q) || 0; s.echt = n > 0; if (n) voorraad.set(q, n - 1);
    const [w, d] = maat(s.v, s.r); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x + w); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z + d); y0 = Math.min(y0, s.y);
  }
  const dx = Math.round((x0 + x1) / 2), dz = Math.round((z0 + z1) / 2);
  return uit.map(s => ({ ...s, x: s.x - dx, y: s.y - y0, z: s.z - dz })).sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
}
