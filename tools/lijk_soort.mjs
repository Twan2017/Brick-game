import fs from 'fs';
const t=fs.readFileSync('js/modellen2.js','utf8');const pak=n=>eval(t.slice(t.indexOf('[',t.indexOf(`export const ${n} =`)),t.indexOf('\n];',t.indexOf(`export const ${n} =`))+2));
const NAAM=pak('NAAM'),THEMA=pak('THEMA');const RN=NAAM.map(([s,r])=>[s,new RegExp('(?:'+r+')')]),RT=THEMA.map(([s,r])=>[s,new RegExp('\\b(?:'+r+')')]);
const S=JSON.parse(fs.readFileSync('data/sets.json')),m=JSON.parse(fs.readFileSync('data/meta.json'));const pl=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const u={};for(const s of S){const n=pl(s[1]),th=pl(m.themas[s[3]]+' / '+(s[4]||''));u[s[0]]=[(RN.find(([,r])=>r.test(n))||[null])[0],(RT.find(([,r])=>r.test(th))||[null])[0],th]}
fs.writeFileSync('soort.json',JSON.stringify(u));
