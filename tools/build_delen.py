#!/usr/bin/env python3
"""Maakt per set de echte onderdelenlijst uit rb.db (Rebrickable).

Gebruik:  python3 tools/build_delen.py rb.db data
data/delen/NN.json  onderdelen: [naam, kleurnummer, foto]  (PER per bestand, meest gebruikte eerst)
data/lijst/NN.json  per set: [onderdeel, aantal, onderdeel, aantal, ...]  zonder reservestenen
"""
import collections, json, os, re, shutil, sqlite3, sys

PER, LIJSTEN = 2500, 64
FOTO = 'https://cdn.rebrickable.com/media/parts/'


def kort(u):
    if not u or not u.startswith(FOTO):
        return 0
    u = u[len(FOTO):]
    m = re.fullmatch(r'elements/(\d+)\.jpg', u)
    return int(m[1]) if m else u


def vak(num):
    h = 0
    for ch in num:
        h = (h * 31 + ord(ch)) & 0xffffffff
    return h % LIJSTEN


def main(db, uit):
    c = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    q = lambda s: c.execute(s).fetchall()
    dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    namen = [k[0] for k in json.load(open(f'{uit}/meta.json', encoding='utf-8'))['kleuren']]
    kleur = {i: namen.index(n) for i, n in q('select id,name from colors') if n in namen}
    naam = dict(q('select part_num,name from parts'))
    inv = {}
    for i, v, s in q('select id,version,set_num from inventories'):
        if s not in inv or v < inv[s][0]:
            inv[s] = (v, i)
    regels, foto, figs, subs = collections.defaultdict(list), {}, collections.defaultdict(list), collections.defaultdict(list)
    for i, p, k, n, u in q('select inventory_id,part_num,color_id,quantity,img_url from inventory_parts where not is_spare'):
        regels[i].append((p, k, n))
        if u and (p, k) not in foto:
            foto[p, k] = kort(u)
    for i, f, n in q('select inventory_id,fig_num,quantity from inventory_minifigs'):
        figs[i].append((f, n))
    for i, s, n in q('select inventory_id,set_num,quantity from inventory_sets'):
        subs[i].append((s, n))

    def tel(num, keer, som, diep=0):
        if num not in inv or diep > 4:
            return
        i = inv[num][1]
        for p, k, n in regels[i]:
            som[p, k] += n * keer
        for f, n in figs[i]:
            tel(f, n * keer, som, diep + 1)

    lijsten, vaak, klopt = {}, collections.Counter(), collections.Counter()
    for num, stenen in q('select set_num,num_parts from sets where num_parts>0'):
        som = collections.Counter()
        tel(num, 1, som)
        if sum(som.values()) != stenen:  # dozen die uit andere sets bestaan
            extra = som.copy()
            for s, n in subs[inv[num][1]] if num in inv else []:
                tel(s, n, extra, 1)
            if abs(sum(extra.values()) - stenen) < abs(sum(som.values()) - stenen):
                som = extra
        klopt['gelijk' if sum(som.values()) == stenen else 'anders' if som else 'geen lijst'] += 1
        if som:
            lijsten[num] = som
            vaak.update(som.keys())
    ix = {d: n for n, (d, _) in enumerate(vaak.most_common())}
    for m in ('delen', 'lijst'):
        shutil.rmtree(f'{uit}/{m}', ignore_errors=True)
        os.makedirs(f'{uit}/{m}')
    alle = [[naam[p], kleur.get(k, -1), foto.get((p, k), 0)] for p, k in ix]
    for i in range(0, len(alle), PER):
        with open(f'{uit}/delen/{i // PER:02d}.json', 'w', encoding='utf-8') as f:
            f.write(dump(alle[i:i + PER]))
    vakken = [{} for _ in range(LIJSTEN)]
    for num, som in lijsten.items():
        vakken[vak(num)][num] = [x for d, n in sorted(som.items(), key=lambda e: ix[e[0]]) for x in (ix[d], n)]
    for i, v in enumerate(vakken):
        with open(f'{uit}/lijst/{i:02d}.json', 'w', encoding='utf-8') as f:
            f.write(dump(v))
    print(dict(klopt), len(alle), 'onderdelen')


if __name__ == '__main__':
    main(*sys.argv[1:3])
