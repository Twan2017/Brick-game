#!/usr/bin/env python3
"""Zet echte sets in LDraw-formaat om naar data/echt/.

Gebruik: python3 tools/build_echt.py <map van ldraw-parts-library> data rb.db
Bron: https://github.com/gkjohnson/ldraw-parts-library (LDraw Parts Library en Official Model Repository,
CC BY, met de namen van de makers). Alleen modellen met een open licentie gaan mee.
"""
import base64, collections, gzip, json, math, os, re, sqlite3, struct, sys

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
    def __init__(self, pad):
        self.ix, self.cache = {}, {}
        for d in ('p', 'parts'):
            for w, _, fs in os.walk(f'{pad}/complete/ldraw/{d}'):
                for f in fs:
                    r = os.path.relpath(f'{w}/{f}', f'{pad}/complete/ldraw/{d}').replace('\\', '/').lower()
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


def main(pad, uitmap, db):
    bieb = Bieb(pad)
    c = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    kl = c.execute('select id,name,rgb,is_trans from colors order by id').fetchall()
    ix = {i: n for n, (i, *_ ) in enumerate(kl)}
    ld = {}
    for r in open(f'{pad}/complete/ldraw/LDConfig.ldr', encoding='utf-8', errors='replace'):
        m = re.search(r'!COLOUR\s+(\S+)\s+CODE\s+(\d+)\s+VALUE\s+#(\w{6})(.*)', r)
        if m:
            ld[int(m[2])] = (m[3], 'ALPHA' in m[4])

    def kleur_ix(k):
        rgb, tr = ld.get(k, (f'{k & 0xffffff:06x}' if k >= 0x2000000 else '888888', False))
        p = [int(rgb[i:i + 2], 16) for i in (0, 2, 4)]
        af = lambda q: sum((a - int(q[2][i:i + 2], 16)) ** 2 for a, i in zip(p, (0, 2, 4))) + (0 if bool(q[3]) == tr else 1e6)
        if k in ix and af(kl[ix[k]]) < 4000:
            return ix[k]
        return min(range(len(kl)), key=lambda i: af(kl[i]))

    sets = dict(c.execute('select set_num,num_parts from sets'))
    vormen, vorm_ix, modellen, mis = [], {}, {}, collections.Counter()
    for f in sorted(os.listdir(f'{pad}/models')):
        if not f.lower().endswith('.mpd'):
            continue
        tekst = open(f'{pad}/models/{f}', encoding='utf-8', errors='replace').read()
        nr = re.match(r'(\d+)(-\d)?\b', f)
        num = nr[1] + (nr[2] or '-1')
        if '!LICENSE Redistributable under CCAL' not in tekst or num not in sets:
            print('overgeslagen:', f)
            continue
        d, eerste, ruw = bestanden(tekst)
        maker = re.search(r'^0\s+Author:\s*(.+?)\s*$', tekst, re.M)
        isdeel = {n for n, r in ruw.items() if any(re.search(r'LDRAW_ORG\s+(Unofficial_)?(Part|Subpart|Primitive|Shortcut|8_|48_)', x, re.I) for x in r[:15]) or n.endswith('.dat')}
        stuks = []

        def loop(n, m, k, diep=0):
            for r in d[n]:
                if r[0] != 1:
                    continue
                kk = k if r[1] in (16, 24) else r[1]
                mm = mul(m, r[2])
                naam = r[3]
                if naam in d and naam not in isdeel and diep < 20:
                    loop(naam, mm, kk, diep + 1)
                elif naam in d or naam in bieb.ix:
                    stuks.append((naam, kk, mm, naam in d))
                else:
                    mis[naam] += 1

        loop(eerste, NUL, 7)
        eigen = {n: d[n] for n in isdeel}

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

        geo = {}

        def vorm(naam, e):
            sl = (num if e else '') + '/' + naam
            if sl not in geo:
                geo[sl] = meetkunde(bieb, naam, eigen)
            return sl, geo[sl]

        rij = []
        for g in groepen:
            naam, k, m, e = g[0]
            sl, basis = vorm(naam, e)
            inv = omgekeerd(m) if len(g) > 1 else None
            if inv:
                rel = [(vorm(n, e2), k2, mul(inv, m2)) for n, k2, m2, e2 in g[1:]]
                sl += '+' + repr([(v[0], k2, tuple(round(q, 2) for q in r)) for v, k2, r in rel])
                if sl not in vorm_ix:
                    som = collections.defaultdict(list, {kk: list(t) for kk, t in basis.items()})
                    for (_, g2), k2, r in rel:
                        for kk, ts in g2.items():
                            f_ = det(r) < 0
                            for t in ts:
                                q = tuple(punt(r, p) for p in t)
                                som[(16 if k2 == k else k2) if kk == 16 else kk].append(q[::-1] if f_ else q)
                    basis = som
            if sl not in vorm_ix:
                vorm_ix[sl] = len(vormen) if basis else None
                if basis:
                    vormen.append(basis)
            if vorm_ix[sl] is not None:
                rij.append((vorm_ix[sl], kleur_ix(k), m))
        modellen[num] = (maker[1] if maker else 'onbekend', rij, f)
        print(num, f[:36], len(rij), '/', sets[num], collections.Counter(re.sub(r'^\d+ - ', '', n) for n, *_ in stuks).most_common(3) if len(rij) > sets[num] * 1.15 else '')

    # Compact opslaan: hoekpunten in tienden van een LDU, driehoeken als nummers.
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
                kop.append([-1 if k == 16 else kleur_ix(k), n])
        p = [v for h in hoek for v in h]
        # Verschillen in plaats van hele getallen: dat pakt veel kleiner in.
        dp = [p[i] - (p[i - 3] if i > 2 else 0) for i in range(len(p))]
        dt = [tri[i] - (tri[i - 1] if i else 0) for i in range(len(tri))]
        w = lambda l: struct.pack(f'<{len(l)}h', *[((v + 32768) & 65535) - 32768 for v in l])
        assert len(hoek) < 65536
        return [len(hoek), kop, w(dp) + w(dt)]

    gebruikt = collections.Counter(v for _, r, _ in modellen.values() for v in {x[0] for x in r})
    ingepakt = {v: pak(vormen[v]) for v in gebruikt}
    os.makedirs(f'{uitmap}/echt', exist_ok=True)
    for f in os.listdir(f'{uitmap}/echt'):
        os.remove(f'{uitmap}/echt/{f}')
    dump = lambda x: json.dumps(x, separators=(',', ':'), ensure_ascii=False)
    # Sets die veel vormen delen, komen samen in een bundel van hooguit een paar MB.
    over = sorted(modellen, key=lambda n: -sum(len(ingepakt[v][2]) for v in {x[0] for x in modellen[n][1]}))
    index, b = {}, 0
    while over:
        groep, vs = [], set()
        while over:
            maat = lambda n: sum(len(ingepakt[v][2]) for v in {x[0] for x in modellen[n][1]} - vs)
            best = min(over, key=maat) if groep else over[0]
            if groep and sum(len(ingepakt[v][2]) for v in vs) + maat(best) > 3.4e6:
                break
            groep.append(best)
            over.remove(best)
            vs |= {x[0] for x in modellen[best][1]}
        r = lambda v: round(v, 3) if v % 1 else int(v)
        blok = b''.join(ingepakt[v][2] for v in sorted(vs))
        data = {'vormen': [[v, ingepakt[v][0], ingepakt[v][1]] for v in sorted(vs)], 'blok': base64.b64encode(gzip.compress(blok, 9, mtime=0)).decode(), 'sets': {n: [[v, k] + [r(q) for q in m] for v, k, m in modellen[n][1]] for n in groep}}
        with open(f'{uitmap}/echt/{b:02d}.json', 'w', encoding='utf-8') as f:
            f.write(dump(data))
        for n in groep:
            index[n] = [b, len(modellen[n][1]), modellen[n][0]]
        b += 1
    with open(f'{uitmap}/echt/index.json', 'w', encoding='utf-8') as f:
        f.write(dump(index))
    print(len(index), 'echte sets in', b, 'bundels', len(ingepakt), 'vormen')


if __name__ == '__main__':
    main(*sys.argv[1:4])
