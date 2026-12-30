#!/usr/bin/env python3
"""Maakt de databestanden van Bouwdoos uit rb.db (de Rebrickable-database als SQLite).

Gebruik:  python3 tools/build_data.py rb.db data
Alleen de standaardbibliotheek van Python is nodig.
"""
import collections, gzip, json, os, re, sqlite3, sys

SHARDS = 16
DIM = re.compile(r'(?<![\d/.])(\d+)\s*x\s*(\d+)(?:\s*x\s*(\d+\s+\d/\d|\d/\d|\d+)(?![\d.]))?')


def plates(txt, default):
    """Hoogte in 'platen' (1 steen = 3 platen)."""
    if not txt:
        return default
    total = 0.0
    for bit in txt.split():
        if '/' in bit:
            a, b = bit.split('/')
            total += int(a) / int(b)
        else:
            total += int(bit)
    return max(1, round(total * 3))


def shape(name, cat):
    """Vertaalt een onderdeelnaam naar [soort, breedte, diepte, hoogte] of None."""
    n = name
    low = n.lower()
    if any(s in low for s in ('sticker', 'quatro', 'modulex', 'fabuland', 'homemaker', 'primo', 'electric', 'motor')):
        return None
    duplo = low.startswith('duplo ')
    if duplo:
        n, low = n[6:], low[6:]
        if not low.startswith(('brick', 'plate')):
            return None
    m = re.match(r'technic axle (\d+)', low)
    if m:
        return ['as', int(m[1]), 1, 1]
    if low.startswith(('technic pin long', 'technic axle pin 3l')):
        return ['pen', 3, 1, 1] if 'connector' not in low else None
    if low.startswith(('technic pin', 'technic axle pin')) and 'connector' not in low:
        return ['pen', 1 if '1/2' in low or '3/4' in low else 2, 1, 1]
    m = re.match(r'bar (\d+)l', low)
    if m:
        return ['staaf', int(m[1]), 1, 1]
    if low.startswith('plant') and ('flower' in low or 'leaves' in low):
        d = DIM.search(n)
        w, z = (int(d[1]), int(d[2])) if d else (1, 1)
        if max(w, z) > 8:
            return None
        return ['bloem', 1, 1, 1] if w * z == 1 else ['blad', w, z, 1]
    m = re.match(r'(wheel|tyre|tire)s?\b.*?([\d.]+)\s*(?:mm)?\s*(?:d\.?)?\s*x\s*([\d.]+)', low)
    if m and 'cover' not in low and 'holder' not in low:
        try:
            dia, wid = float(m[2]), float(m[3])
        except ValueError:
            return None
        if dia < wid:
            dia, wid = wid, dia
        if not 6 <= dia <= 110:
            return None
        s = max(1, round(dia / 8))
        return ['wiel' if m[1] == 'wheel' else 'band', max(1, round(wid / 8)), s, max(2, round(dia / 3.2))]
    d = DIM.search(n)
    if not d:
        return None
    a, b = int(d[1]), int(d[2])
    if not (1 <= a <= 50 and 1 <= b <= 50):
        return None
    lo, hi = min(a, b), max(a, b)
    h = d[3]

    def is_(*p):
        return low.startswith(p)

    if is_('baseplate'):
        return ['bouwplaat', hi, lo, 1]
    if is_('technic beam', 'technic liftarm') and lo == 1 and 'thin' not in low:
        return ['balk', hi, 1, 3]
    if is_('technic brick') and lo == 1:
        return ['gatsteen', hi, 1, 3]
    if is_('technic plate'):
        r = ['plaat', hi, lo, 1]
    elif is_('cone'):
        r = ['kegel', a, b, plates(h, 3)]
    elif is_('dish'):
        r = ['schotel', a, b, 1 if a < 4 else 2]
    elif is_('window'):
        r = ['raam', hi, lo, plates(h, 6)]
    elif is_('door'):
        r = ['deur', hi, lo, plates(h, 15)]
    elif is_('panel'):
        r = ['paneel', hi, lo, plates(h, 3)]
    elif is_('fence'):
        r = ['hek', hi, lo, plates(h, 3)]
    elif is_('bracket'):
        r = ['plaat', hi, lo, 1]
    elif is_('wedge plate'):
        # Eerste maat is de lengte, tweede de breedte.
        side = 'wigl' if 'left' in low else 'wigr' if 'right' in low else 'wig'
        r = [side, b, a, 1]
    elif is_('brick arch', 'arch'):
        r = ['boog', hi, lo, plates(h, 3)]
    elif is_('brick sloped', 'slope', 'roof'):
        if 'inverted' in low:
            r = ['oschuin', b, a, plates(h, 3)]
        elif 'double' in low:
            r = ['nok', b, a, plates(h, 3)]
        elif re.search(r'\b(30|18|10|25)°', n) and h:
            r = ['kaas', b, a, plates(h, 2)]
        else:
            r = ['schuin', b, a, plates(h, 3)]
    elif is_('brick curved'):
        r = ['bol', b, a, plates(h, 2)]
    elif is_('wedge'):
        r = ['schuin', b, a, plates(h, 3)]
    elif is_('brick round', 'cylinder'):
        r = ['rsteen', a, b, plates(h, 3)]
    elif is_('plate round', 'plate special round'):
        r = ['rplaat', a, b, 1]
    elif is_('tile round', 'tile special round'):
        r = ['rtegel', a, b, 1]
    elif is_('brick'):
        r = ['hoeksteen' if 'corner' in low and a == b else 'steen', hi, lo, plates(h, 3)]
    elif is_('plate'):
        if 'jumper' in low or 'with 1 stud' in low:
            r = ['springer', hi, lo, 1]
        else:
            r = ['hoekplaat' if 'corner' in low and a == b and 'round' not in low else 'plaat', hi, lo, plates(h, 1)]
    elif is_('tile'):
        r = ['tegel', hi, lo, 1]
    else:
        return None
    if r[0] in ('rsteen', 'rplaat', 'rtegel', 'kegel', 'schotel') and a != b:
        r = [{'rsteen': 'steen', 'rplaat': 'plaat', 'rtegel': 'tegel'}.get(r[0], 'steen'), hi, lo, r[3]]
    if duplo:
        if r[0] not in ('steen', 'plaat') or r[1] > 24:
            return None
        r = ['d' + r[0], r[1] * 2, r[2] * 2, r[3] * 2]
    return None if r[3] > 40 else r


def shard(num):
    h = 0
    for ch in num:
        h = (h * 31 + ord(ch)) & 0xffffffff
    return h % SHARDS


def main(db, out):
    c = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    q = lambda s: c.execute(s).fetchall()
    dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    os.makedirs(f'{out}/dozen', exist_ok=True)

    cats = dict(q('select id,name from part_categories'))
    colors = {i: (n, rgb, t) for i, n, rgb, t in q('select id,name,rgb,is_trans from colors')}
    shapes, shape_ix, part_shape, part_cat = [], {}, {}, {}
    for num, name, cat in q('select part_num,name,part_cat_id from parts'):
        part_cat[num] = cat
        s = shape(name, cats[cat])
        if s:
            k = tuple(s)
            if k not in shape_ix:
                shape_ix[k] = len(shapes)
                shapes.append(s)
            part_shape[num] = shape_ix[k]

    themes = {i: (n, p) for i, n, p in q('select id,name,parent_id from themes')}

    def root(t):
        while themes[t][1]:
            t = themes[t][1]
        return t

    inv = {}
    for i, v, s in q('select id,version,set_num from inventories order by version'):
        inv[s] = i  # nieuwste versie wint
    ip = collections.defaultdict(list)
    for i, p, col, n in q('select inventory_id,part_num,color_id,quantity from inventory_parts where is_spare=0'):
        ip[i].append((p, col, n))
    isets = collections.defaultdict(list)
    for i, s, n in q('select * from inventory_sets'):
        isets[i].append((s, n))
    ifigs = collections.defaultdict(list)
    for i, f, n in q('select * from inventory_minifigs'):
        ifigs[i].append((f, n))

    def figure(f):
        """Kleuren van hoofd, lijf en benen."""
        r = [14, 1, 0]
        for p, col, _ in ip.get(inv.get(f), []):
            cat = cats[part_cat[p]].lower()
            if 'head' in cat and 'wear' not in cat:
                r[0] = col
            elif 'upper' in cat or 'torso' in cat:
                r[1] = col
            elif 'lower' in cat or 'legs' in cat:
                r[2] = col
        return tuple(r)

    figs = {f: figure(f) for (f,) in q('select fig_num from minifigs')}

    def collect(s, mult, bag, rest, fg, seen):
        i = inv.get(s)
        if i is None or s in seen:
            return
        for p, col, n in ip[i]:
            sh = part_shape.get(p)
            if sh is None:
                rest[part_cat[p]] += n * mult
            else:
                bag[(sh, col)] += n * mult
        for f, n in ifigs[i]:
            fg[figs[f]] += n * mult
        for s2, n in isets[i]:
            collect(s2, n * mult, bag, rest, fg, seen | {s})

    cat_ids = sorted(cats)
    cat_ix = {k: i for i, k in enumerate(cat_ids)}
    color_ids = sorted(colors)
    color_ix = {k: i for i, k in enumerate(color_ids)}
    roots = sorted({root(t) for t in themes}, key=lambda t: themes[t][0])
    root_ix = {k: i for i, k in enumerate(roots)}
    shards = collections.defaultdict(dict)
    rows, tot = [], [0, 0]
    for num, name, year, theme, np, img in q('select set_num,name,year,theme_id,num_parts,img_url from sets order by year desc,set_num'):
        bag, rest, fg = collections.Counter(), collections.Counter(), collections.Counter()
        collect(num, 1, bag, rest, fg, frozenset())
        n = sum(bag.values())
        tot[0] += n
        tot[1] += sum(rest.values())
        pal = collections.Counter()
        for (sh, col), k in bag.items():
            s = shapes[sh]
            pal[col] += k * s[1] * s[2]
        t = root(theme)
        sub = themes[theme][0] if theme != t else ''
        rows.append([num, name, year, root_ix[t], sub, np, n, sum(fg.values()), [color_ix[k] for k, _ in pal.most_common(5)], int(re.search(r'/(\d+)\.jpg$', img)[1]) if img and re.search(r'/\d+\.jpg$', img) else 0])
        if n or rest or fg:
            lots = [x for (s, col), k in sorted(bag.items()) for x in (s, color_ix[col], k)]
            shards[shard(num)][num] = [lots, [x for k, v in rest.most_common() for x in (cat_ix[k], v)],
                                       [x for k, v in fg.items() for x in (*[color_ix[z] for z in k], v)]]

    with open(f'{out}/sets.json', 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(map(dump, rows)) + '\n]\n')
    for i in range(SHARDS):
        with open(f'{out}/dozen/{i:02d}.bin', 'wb') as f:
            f.write(gzip.compress(('{\n' + ',\n'.join(f'{dump(k)}:{dump(v)}' for k, v in shards[i].items()) + '\n}\n').encode(), 9, mtime=0))
    meta = {'shards': SHARDS, 'themas': [themes[t][0] for t in roots],
            'kleuren': [[colors[k][0], colors[k][1], colors[k][2]] for k in color_ids],
            'categorieen': [cats[k] for k in cat_ids], 'vormen': shapes}
    with open(f'{out}/meta.json', 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join(f'{dump(k)}:{dump(v)}' for k, v in meta.items()) + '\n}\n')
    print(len(rows), 'sets;', sum(1 for r in rows if r[6]), 'met bouwbare stenen;', len(shapes), 'vormen;',
          f'{tot[0] / max(1, sum(tot)):.1%} van alle onderdelen bouwbaar')


if __name__ == '__main__':
    main(*sys.argv[1:3])
