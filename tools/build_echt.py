#!/usr/bin/env python3
"""Zet echte sets in LDraw-formaat om naar data/echt/ en data/vorm/.

Gebruik: python3 tools/build_echt.py <map omr> data rb.db <ldraw-map> [<tweede ldraw-map>]
<map omr> bevat omr.json ([nummer, naam, aantal, id, [[model-id, bestandsnaam], ...]]) en mpd/<model-id>.mpd,
opgehaald van https://library.ldraw.org/omr (Official Model Repository, CC BY, met de namen van de makers).
"""
import base64, collections, functools, gzip, json, math, multiprocessing, os, re, shutil, sqlite3, struct, sys

NUL = (0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1)


def mul(a, b):  # a na b
    ax, ay, az, A, B, C, D, E, F, G, H, I = a
    x, y, z, a2, b2, c2, d2, e2, f2, g2, h2, i2 = b
    return (A * x + B * y + C * z + ax, D * x + E * y + F * z + ay, G * x + H * y + I * z + az,
            A * a2 + B * d2 + C * g2, A * b2 + B * e2 + C * h2, A * c2 + B * f2 + C * i2,
            D * a2 + E * d2 + F * g2, D * b2 + E * e2 + F * h2, D * c2 + E * f2 + F * i2,
            G * a2 + H * d2 + I * g2, G * b2 + H * e2 + I * h2, G * c2 + H * f2 + I * i2)


def det(m):
    _, _, _, a, b, c, d, e, f, g, h, i = m
    return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)


def punt(m, p):
    x, y, z = p
    return (m[3] * x + m[4] * y + m[5] * z + m[0], m[6] * x + m[7] * y + m[8] * z + m[1], m[9] * x + m[10] * y + m[11] * z + m[2])


class Bieb:
    def __init__(self, paden):  # eerste map gaat voor
        self.ix, self.cache = {}, {}
        for pad in reversed(paden):
            for d in ('p', 'parts'):
                for w, _, fs in os.walk(f'{pad}/{d}'):
                    for f in fs:
                        r = os.path.relpath(f'{w}/{f}', f'{pad}/{d}').replace('\\', '/').lower()
                        self.ix[r] = (f'{w}/{f}', d)

    def regels(self, naam):
        if naam not in self.cache:
            self.cache[naam] = lees(open(self.ix[naam][0], encoding='utf-8', errors='replace').read().splitlines()) if naam in self.ix else None
        return self.cache[naam]


def norm(n):
    return n.strip().replace('\\', '/').lower()


def lees(rs):
    uit = []
    for r in rs:
        t = r.split()
        if not t:
            continue
        if t[0] == '0':
            if len(t) > 1 and t[1] in ('BFC', 'STEP', '!LDRAW_ORG', 'LDRAW_ORG'):
                uit.append((0, t[1:]))
        elif t[0] == '1' and len(t) >= 15:
            try:
                uit.append((1, kleur(t[1]), tuple(map(float, t[2:14])), norm(' '.join(t[14:]))))
            except ValueError:
                pass
        elif t[0] in '34' and len(t) >= 2 + int(t[0]) * 3:
            n = int(t[0])
            try:
                v = list(map(float, t[2:2 + n * 3]))
            except ValueError:
                continue
            uit.append((n, kleur(t[1]), [tuple(v[i * 3:i * 3 + 3]) for i in range(n)]))
    return uit


def kleur(t):
    return int(t, 16) if t.lower().startswith('0x') else int(t)


def nop(r, h, z=0, seg=12):  # eenvoudige nop: zijkant en bovenkant
    uit, p = [], [(r * math.cos(i / seg * 2 * math.pi), r * math.sin(i / seg * 2 * math.pi)) for i in range(seg)]
    for i in range(seg):
        a, b = p[i], p[(i + 1) % seg]
        uit += [((a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], -h, b[1])), ((a[0], 0, a[1]), (b[0], -h, b[1]), (a[0], -h, a[1]))]
        if 0 < i < seg - 1:
            uit.append(((p[0][0], -h, p[0][1]), a and (p[i][0], -h, p[i][1]), (p[i + 1][0], -h, p[i + 1][1])))
    return uit


NOP, NOP_GROF = nop(6, 4, seg=8), nop(6, 4, seg=6)
WEG = re.compile(r'^(8/|48/)?(stud(3|3a|4|4a|4o|4h|4s|4f\d\w|12|16|21a?|22a?)|stug[34].*|box5-12b?)\.dat$')
OPEN = re.compile(r'^(8/|48/)?stud(a|p01|2|2a|2s2?|6|6a|7|10|13|15|17a?|18a|20|-logo\d?)?\.dat$')


def meetkunde(bieb, naam, eigen, grof=False):
    """Alle driehoeken van een onderdeel: {kleur: [(a,b,c)]}, kleur 16 = kleur van de steen."""
    uit = collections.defaultdict(list)

    def ga(n, m, k, om, diep):
        if n.startswith('48/') and n[3:] in bieb.ix:
            n = n[3:]  # gewone rondingen zijn fijn genoeg
        rs = eigen.get(n) or bieb.regels(n)
        if rs is None or diep > 14:
            return
        if WEG.match(n):
            return
        if OPEN.match(n):
            f = om ^ (det(m) < 0)
            for t in (NOP_GROF if grof else NOP):
                q = [punt(m, p) for p in t]
                uit[k].append(tuple(q[::-1] if f else q))
            return
        ccw, inv = True, False
        for r in rs:
            if r[0] == 0:
                if r[1][0] == 'BFC':
                    w = r[1][1:]
                    if 'CW' in w:
                        ccw = False
                    if 'CCW' in w:
                        ccw = True
                    if 'INVERTNEXT' in w:
                        inv = True
                continue
            kk = k if r[1] == 16 else r[1]
            if r[0] == 1:
                mm = mul(m, r[2])
                ga(r[3], mm, kk, om ^ inv, diep + 1)
                inv = False
            else:
                if kk == 24:
                    continue
                q = [punt(m, p) for p in r[2]]
                if (not ccw) ^ om ^ (det(m) < 0):
                    q = q[::-1]
                uit[kk].append((q[0], q[1], q[2]))
                if r[0] == 4:
                    uit[kk].append((q[0], q[2], q[3]))

    ga(naam, NUL, 16, False, 0)
    if not grof and sum(map(len, uit.values())) > 2600:
        return meetkunde(bieb, naam, eigen, True)
    return uit


def bestanden(tekst):
    d, nu, eerste = {}, None, None
    for r in tekst.splitlines():
        t = r.strip()
        if t.upper().startswith('0 FILE '):
            nu = norm(t[7:])
            d[nu] = []
            eerste = eerste or nu
        elif t.upper().startswith('0 NOFILE'):
            nu = None
        elif nu is not None:
            d[nu].append(t)
        elif eerste is None:
            nu = eerste = 'main'
            d[nu] = [t]
    return {k: lees(v) for k, v in d.items()}, eerste, {k: v for k, v in d.items()}


B = K = None


def begin(paden, kl):
    global B, K
    B, K = Bieb(paden), Kleuren(paden[0], kl)
    B.gemaakt = set()
    B.meet = functools.lru_cache(700)(lambda naam: meetkunde(B, naam, {}))


class Kleuren:
    def __init__(self, pad, kl):
        self.kl, self.ix, self.ld, self.klaar = kl, {k[0]: n for n, k in enumerate(kl)}, {}, {}
        for r in open(f'{pad}/LDConfig.ldr', encoding='utf-8', errors='replace'):
            m = re.search(r'!COLOUR\s+(\S+)\s+CODE\s+(\d+)\s+VALUE\s+#(\w{6})(.*)', r)
            if m:
                self.ld[int(m[2])] = (m[3], 'ALPHA' in m[4])

    def __call__(self, k):
        if k not in self.klaar:
            rgb, tr = self.ld.get(k, (f'{k & 0xffffff:06x}' if k >= 0x2000000 else '888888', False))
            p = [int(rgb[i:i + 2], 16) for i in (0, 2, 4)]
            af = lambda q: sum((a - int(q[2][i:i + 2], 16)) ** 2 for a, i in zip(p, (0, 2, 4))) + (0 if bool(q[3]) == tr else 1e6)
            self.klaar[k] = self.ix[k] if k in self.ix and af(self.kl[self.ix[k]]) < 4000 else min(range(len(self.kl)), key=lambda i: af(self.kl[i]))
        return self.klaar[k]


# Compact opslaan: hoekpunten in tienden van een LDU, driehoeken als nummers, verschillen in plaats van hele getallen.
def pak(g):
    hoek, kop, tri = {}, [], []
    for k, ts in sorted(g.items(), key=lambda e: e[0] != 16):
        n = 0
        for t in ts:
            i = [hoek.setdefault(tuple(max(-32767, min(32767, round(v * 10))) for v in p), len(hoek)) for p in t]
            if len(set(i)) == 3:
                tri += i
                n += 1
        if n:
            kop.append([-1 if k == 16 else K(k), n])
    if len(hoek) > 65535 or not kop:
        return None
    p = [v for h in hoek for v in h]
    dp = [p[i] - (p[i - 3] if i > 2 else 0) for i in range(len(p))]
    dt = [tri[i] - (tri[i - 1] if i else 0) for i in range(len(tri))]
    w = lambda l: struct.pack(f'<{len(l)}h', *[((v + 32768) & 65535) - 32768 for v in l])
    return [len(hoek), kop, w(dp) + w(dt)]


def model(taak):
    mid, pad = taak
    tekst = open(pad, encoding='utf-8', errors='replace').read()
    if not re.search(r'!LICEN[SC]E .*(CCAL|CC BY|CC0)', tekst):
        return mid, None, [], {}, {}
    bieb = B
    d, eerste, ruw = bestanden(tekst)
    maker = re.search(r'^0\s+Author:\s*(.+?)\s*$', tekst, re.M)
    isdeel = {n for n, r in ruw.items() if any(re.search(r'LDRAW_ORG\s+(Unofficial_)?(Part|Subpart|Primitive|Shortcut|8_|48_)', x, re.I) for x in r[:15]) or n.endswith('.dat')}
    stuks, mis = [], collections.Counter()

    def loop(n, m, k, diep=0):
        for r in d[n]:
            if r[0] != 1:
                continue
            kk = k if r[1] in (16, 24) else r[1]
            mm = mul(m, r[2])
            naam = r[3]
            if naam in d and naam not in isdeel and diep < 20:
                loop(naam, mm, kk, diep + 1)
            elif naam in bieb.ix or naam in d:
                stuks.append((naam, kk, mm, naam not in bieb.ix))
            else:
                mis[naam] += 1

    loop(eerste, NUL, 7)
    eigen = {n: d[n] for n in isdeel if n not in bieb.ix}
    num = mid

    # Wat bij LEGO als een stuk telt, wordt hier ook een stuk: lijf met armen en handen, benen, touwen en slangen.
    def soort(naam):
        b = re.sub(r'^\d+ - ', '', naam)
        if re.match(r'973', b) or re.match(r'(3814|76382)', b):
            return 'lijf'
        if re.match(r'(3818|3819|3820|983|981|982)\w*\.dat', b):
            return 'arm'
        if re.match(r'(3815|41879)', b):
            return 'heup'
        if re.match(r'(3816|3817|970|971|972)', b):
            return 'been'
        if re.match(r'(ls\d|75[4-8]\.|209\.|\d-\d+cyl|lsynth|s/?seg|.*(segment|rope|string|hose|chain|cable|flex|rubber|band)).*', b):
            return 'touw'
        return ''

    groepen, open_ = [], {}
    for naam, k, m, e in stuks:
        t = soort(naam)
        if t in ('arm', 'been'):
            g = open_.get('lijf' if t == 'arm' else 'heup')
            if g is not None and len(g) < (5 if t == 'arm' else 3):
                g.append((naam, k, m, e))
                continue
        if t == 'touw':
            g = open_.get('touw')
            if g is not None and g[-1][1] == k:
                g.append((naam, k, m, e))
                continue
        g = [(naam, k, m, e)]
        groepen.append(g)
        open_.pop('touw', None)
        if t in ('lijf', 'heup', 'touw'):
            open_[t] = g

    def omgekeerd(m):
        x, y, z, a, b, c, d_, e, f, g, h, i = m
        q = det(m)
        if abs(q) < 1e-9:
            return None
        r = ((e * i - f * h) / q, (c * h - b * i) / q, (b * f - c * e) / q, (f * g - d_ * i) / q, (a * i - c * g) / q, (c * d_ - a * f) / q, (d_ * h - e * g) / q, (b * g - a * h) / q, (a * e - b * d_) / q)
        return mul((0, 0, 0) + r, (-x, -y, -z, 1, 0, 0, 0, 1, 0, 0, 0, 1))

    zelf, uit = {}, {}

    def basis(naam, e):
        if not e:
            return B.meet(naam)
        if naam not in zelf:
            zelf[naam] = meetkunde(bieb, naam, eigen)
        return zelf[naam]

    rij = []
    for g in groepen:
        naam, k, m, e = g[0]
        sl = (num + '/' if e else '') + naam
        inv = omgekeerd(m) if len(g) > 1 else None
        rel = [((num + '/' if e2 else '') + n, n, e2, k2, mul(inv, m2)) for n, k2, m2, e2 in g[1:]] if inv else []
        if rel:
            sl += '+' + repr([(v, '=' if k2 == k else K(k2), tuple(round(q, 1) if i < 3 else round(q, 2) for i, q in enumerate(r))) for v, _, _, k2, r in rel])
        if sl not in B.gemaakt and sl not in uit:
            som = collections.defaultdict(list, {kk: list(t) for kk, t in basis(naam, e).items()})
            for _, n, e2, k2, r in rel:
                f_ = det(r) < 0
                for kk, ts in basis(n, e2).items():
                    for t in ts:
                        q = tuple(punt(r, p) for p in t)
                        som[(16 if k2 == k else k2) if kk == 16 else kk].append(q[::-1] if f_ else q)
            uit[sl] = pak(som) if som else None
            B.gemaakt.add(sl)
        rij.append((sl, K(k), m))
    return mid, maker[1] if maker else 'onbekend', rij, uit, mis


def breedte(rij):
    x = [m[0] for _, _, m in rij]
    return min(x) - 60, max(x) + 60


def main(omr, uitmap, db, *paden):
    c = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    kl = c.execute('select id,name,rgb,is_trans from colors order by id').fetchall()
    sets = dict(c.execute('select set_num,num_parts from sets'))
    lijst = [r for r in json.load(open(f'{omr}/omr.json')) if sets.get(r[0])]
    taken = [(m, f'{omr}/mpd/{m}.mpd') for r in lijst for m, _ in r[4]]
    M, vormen, mis = {}, {}, collections.Counter()
    with multiprocessing.Pool(os.cpu_count(), begin, (paden, kl)) as pool:
        for i, (mid, maker, rij, uit, mi) in enumerate(pool.imap_unordered(model, taken, 4)):
            M[mid] = (maker, rij)
            mis.update(mi)
            for s, v in uit.items():
                vormen.setdefault(s, v)
            if i % 200 == 0:
                print(i, len(vormen), flush=True)
    for mid, (maker, rij) in M.items():
        M[mid] = (maker, [r for r in rij if vormen.get(r[0])])
    gekozen, af = {}, []
    for num, naam, _, _, ms in lijst:
        N, kan = sets[num], [(M[m][0], M[m][1]) for m, _ in ms if M[m][0] and M[m][1]]
        if len(kan) > 1:  # alle modellen naast elkaar, als ze samen in de doos passen
            som, x = [], 0
            for _, rij in sorted(kan, key=lambda e: -len(e[1])):
                a, b = breedte(rij)
                som += [(s, k, (m[0] - a + x,) + tuple(m[1:])) for s, k, m in rij]
                x += b - a + 40
            kan.append((' en '.join(dict.fromkeys(k[0] for k in kan)), som))
        # Voorkeur: het hoofdmodel van de doos; daarna wat het dichtst bij het echte aantal komt.
        hoofd = [(M[m][0], M[m][1]) for m, s in ms if M[m][0] and M[m][1] and (s == num or s in HOOFD)]
        best = min(kan, key=lambda e: abs(len(e[1]) - N), default=None)
        if hoofd and 0.6 * N <= len(hoofd[0][1]) <= 1.4 * N + 3:
            best = hoofd[0]
        if best and (0.6 if hoofd else 0.75) * N <= len(best[1]) <= 1.4 * N + 3:
            gekozen[num] = best
        else:
            af.append((num, naam, N, len(best[1]) if best else 0))
    gebruikt = collections.Counter(s for _, r in gekozen.values() for s in {q[0] for q in r})
    vaak = [s for s, n in gebruikt.most_common() if n >= VAAK]
    nr = {s: i for i, s in enumerate(vaak)}
    dump = lambda x: json.dumps(x, separators=(',', ':'), ensure_ascii=False)
    r3 = lambda v: round(v, 3) if v % 1 else int(v)

    def bundel(ss):
        return {'vormen': [[i, vormen[s][0], vormen[s][1]] for i, s in ss], 'blok': base64.b64encode(gzip.compress(b''.join(vormen[s][2] for _, s in ss), 9, mtime=0)).decode()}

    for m in ('echt', 'vorm'):
        shutil.rmtree(f'{uitmap}/{m}', ignore_errors=True)
        os.makedirs(f'{uitmap}/{m}')
    tot = [0, 0]
    for i in range(0, len(vaak), BLOK):
        with open(f'{uitmap}/vorm/{i // BLOK}.json', 'w') as f:
            tot[0] += f.write(dump(bundel([(j, vaak[j]) for j in range(i, min(i + BLOK, len(vaak)))])))
    index = {}
    for num, (maker, rij) in gekozen.items():
        eigen = {s: -1 - i for i, s in enumerate(dict.fromkeys(q[0] for q in rij if q[0] not in nr))}
        with open(f'{uitmap}/echt/{num}.json', 'w') as f:
            tot[1] += f.write(dump({**bundel([(i, s) for s, i in eigen.items()]), 'set': [[nr.get(s, eigen.get(s)), k] + [r3(q) for q in m] for s, k, m in rij]}))
        index[num] = [len(rij), maker]
    with open(f'{uitmap}/offline.json', 'w') as f:  # verhoog daarna ook brick-sets-<nummer> in sw.js
        f.write(dump({'vorm': len(os.listdir(f'{uitmap}/vorm')), 'dozen': len(os.listdir(f'{uitmap}/dozen'))}))
    with open(f'{uitmap}/echt/index.json', 'w', encoding='utf-8') as f:
        f.write(dump(index))
    print(len(index), 'sets;', len(af), 'afgevallen;', len(vormen), 'vormen;', len(vaak), 'gedeeld; MB gedeeld/per set:', tot[0] // 10**6, tot[1] // 10**6)
    print('mist vaak:', mis.most_common(15))
    print('afgevallen:', af[:25])


HOOFD = {'17101-1_Vernie'}  # model op de foto, als de bestandsnaam dat niet zegt
BLOK, VAAK = 48, 5  # vormen per gedeeld bestand; vanaf hoeveel sets een vorm gedeeld is

if __name__ == '__main__':
    main(*sys.argv[1:])
