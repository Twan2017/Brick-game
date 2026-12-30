#!/usr/bin/env python3
"""Maakt de 3D-sets klein: data/echt/*.json, data/vorm/*.json (van build_echt.py) en data/dozen/*.json worden .bin.

Gebruik: python3 tools/pak_echt.py data      Verhoog daarna brick-sets-<nummer> in sw.js.
Een .bin is gzip van: lengte van de kop (4 bytes), kop (JSON), hoekpunten (x, y, z; verschillen), driehoeken, stenen.
Alle getallen staan als eerst alle lage bytes en dan alle hoge bytes; dat perst beter. data/dozen/*.bin is gewoon gzip van JSON.
"""
import base64, collections, glob, gzip, json, os, struct, sys
import numpy as np

Q = 2  # hoekpunten in stapjes van 0,2 LDU (0,08 mm)
BEKEND = '10294 17101 10179 10256 10276 10214 10220 21318 6285 10240 21309 10252 10224 928 21019 10283 6080 21303 75060 7784 21325 5571 10212 10030 75192 7327'.split()
dump = lambda x: json.dumps(x, separators=(',', ':'), ensure_ascii=False).encode()
sch = lambda a: (lambda b: b[:, 0].tobytes() + b[:, 1].tobytes())(np.asarray(a).astype('<u2').view(np.uint8).reshape(-1, 2))
zig = lambda d: np.where(d < 0, -2 * d - 1, 2 * d)


def zet_om(j):
    d, o, kop, as_, dr = np.frombuffer(gzip.decompress(base64.b64decode(j['blok'])), '<i2') if j['vormen'] else [], 0, [], [[], [], []], []
    for i, nv, g in j['vormen']:
        nt = sum(x[1] for x in g)
        p = np.cumsum(d[o:o + nv * 3].reshape(nv, 3).astype(np.int64), 0)
        o += nv * 3
        f = np.cumsum(d[o:o + nt * 3].astype(np.int64)) & 65535
        o += nt * 3
        u, eerst = np.unique(f, return_index=True)  # hoekpunten op volgorde van gebruik
        volg = u[np.argsort(eerst)]
        r = np.zeros(nv, np.int64)
        r[volg] = np.arange(len(volg))
        f = r[f]
        dp = np.diff(np.round(p[volg] / Q).astype(np.int64), axis=0, prepend=0)
        for a in range(3):
            as_[a].append(zig(dp[:, a]))
        dr.append(np.maximum.accumulate(np.concatenate([[-1], f]))[:-1] + 1 - f)
        kop.append([i, len(volg), g])
    k = {'vormen': kop}
    uit = b''.join(sch(np.concatenate(a)) for a in as_) + sch(np.concatenate(dr)) if kop else b''
    if 'set' in j:
        s, mat = j['set'], {}
        m = [mat.setdefault(tuple(r[5:]), len(mat)) for r in s]
        assert len(mat) < 65536
        k['n'], k['mat'] = len(s), len(mat)
        uit += sch([r[0] & 65535 for r in s]) + sch([r[1] for r in s]) + sch(m)
        for a in (2, 3, 4):
            v = np.array([round(r[a] * 20) for r in s], np.int64)
            v = zig(np.diff(v, prepend=0)).astype('<u4')
            uit += sch(v & 65535) + sch(v >> 16)
        b = np.array(list(mat), '<f4').T.copy().view(np.uint8).reshape(-1, 4)
        uit += b''.join(b[:, i].tobytes() for i in range(4))
    kb = dump(k)
    return gzip.compress(struct.pack('<I', len(kb)) + kb + uit, 9, mtime=0)


def main(D):
    for f in glob.glob(f'{D}/echt/*-*.json') + glob.glob(f'{D}/vorm/*.json'):
        with open(f[:-4] + 'bin', 'wb') as h:
            h.write(zet_om(json.load(open(f))))
        os.remove(f)
    for f in glob.glob(f'{D}/dozen/*.json'):
        with open(f[:-4] + 'bin', 'wb') as h:
            h.write(gzip.compress(open(f, 'rb').read(), 9, mtime=0))
        os.remove(f)
    mb = lambda fs: sum(os.path.getsize(f) for f in fs) / 1e6
    ix, S = json.load(open(f'{D}/echt/index.json')), {r[0]: r for r in json.load(open(f'{D}/sets.json'))}
    # De kleine download: bekende sets, daarna om de beurt uit elk thema de nieuwste flinke set.
    klein, th = [n + '-1' for n in BEKEND if n + '-1' in ix], collections.defaultdict(list)
    for n in sorted(ix, key=lambda n: -S[n][2]):
        if n not in klein and S[n][9] and 100 <= S[n][5] <= 1500 and os.path.getsize(f'{D}/echt/{n}.bin') < 60000:
            th[S[n][3]].append(n)
    rij = sorted(th.values(), key=len, reverse=True)
    while len(klein) < 200 and any(rij):
        for l in rij:
            if l and len(klein) < 200:
                klein.append(l.pop(0))
    vorm, dozen = glob.glob(f'{D}/vorm/*.bin'), glob.glob(f'{D}/dozen/*.bin')
    o = {'vorm': len(vorm), 'dozen': len(dozen), 'mb': round(mb(vorm + dozen + glob.glob(f'{D}/echt/*.bin'))), 'mbklein': round(mb(vorm + [f'{D}/echt/{n}.bin' for n in klein])), 'klein': klein}
    open(f'{D}/offline.json', 'wb').write(dump(o))
    print({k: v for k, v in o.items() if k != 'klein'}, len(klein), 'grootste', max(glob.glob(f'{D}/echt/*.bin'), key=os.path.getsize))


main(sys.argv[1])
