#!/usr/bin/env python3
"""Maakt de tekeningen die op landgrenzen rusten opnieuw uit data/countries.geojson.

    pip install shapely cairosvg
    python3 tools/build-art.py

Schrijft in index.html de symbolen logo, i-ALL/EU/AM/AS/OC/AF, m-shape en m-trace, de vorm #fe-land, de hoogtelijnen #topo
en het tekenwerk van de schijf op het startscherm (tussen <!-- art:edge --> en <!-- /art:edge -->).
Schrijft in icons/ de app-iconen. Alles is een schijf: land als dikke laag op zee, de zee loopt over de rand.
"""
import json, math, random, re
from pathlib import Path
from shapely import make_valid
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
GEO = json.loads((ROOT / 'data/countries.geojson').read_text())
CONT = {k: v['cont'] for k, v in json.loads((ROOT / 'data/countries.json').read_text()).items()}


# ---------- kaart ----------
def dense(ring, step=2):
    out = []
    for (a, b), (c, d) in zip(ring, ring[1:]):
        n = max(1, int(max(abs(c - a), abs(d - b)) / step))
        out += [(a + (c - a) * i / n, b + (d - b) * i / n) for i in range(n)]
    return out + [tuple(ring[-1])]

LAND = []   # (landcode, werelddeel, [ringen])
for f in GEO['features']:
    g, code = f['geometry'], f['properties']['c']
    for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
        if code != 'RU':
            LAND.append((code, CONT.get(code), [dense([p[:2] for p in r]) for r in poly])); continue
        # Rusland gesplitst op de Oeral
        for cont, part in (('EU', box(0, 40, 60, 90)), ('AS', box(60, 40, 180, 90)), ('AS', box(-180, 40, -160, 90))):
            cut = make_valid(Polygon(poly[0], poly[1:])).intersection(part)
            for p in getattr(cut, 'geoms', [cut]):
                if p.geom_type == 'Polygon' and not p.is_empty: LAND.append((code, cont, [dense(list(p.exterior.coords))]))

def projector(lat0, lon0, reach, kind):
    """Punt naar de eenheidsschijf. reach = graden van het midden tot de rand. ae: afstanden kloppen (de echte plattekaart), laea: oppervlaktes kloppen."""
    a0, l0, R = math.radians(lat0), math.radians(lon0), math.radians(reach)
    def f(lon, lat):
        a, l = math.radians(lat), math.radians(lon) - l0
        z = math.acos(max(-1, min(1, math.sin(a0) * math.sin(a) + math.cos(a0) * math.cos(a) * math.cos(l))))
        x, y = math.cos(a) * math.sin(l), math.cos(a0) * math.sin(a) - math.sin(a0) * math.cos(a) * math.cos(l)
        h, r = math.hypot(x, y) or 1, z / R if kind == 'ae' else math.sin(z / 2) / math.sin(R / 2)
        return x / h * r, -y / h * r, z
    return f

# Midden-Amerika is zo smal dat het bij vereenvoudigen wegvalt: een lijn van Mexico naar Colombia houdt het vast.
ISTHMUS = [(-97, 18), (-91, 15.5), (-85.5, 12), (-83, 9), (-79.5, 9), (-75, 7)]

def world(lat0, lon0, reach, kind='laea', keep=lambda code, cont: True):
    f, out = projector(lat0, lon0, reach, kind), []
    for code, cont, rings in LAND:
        if not keep(code, cont): continue
        rr = [[f(*p) for p in r] for r in rings]
        z = [q[2] for r in rr for q in r]
        if min(z) > math.radians(reach + 3) or max(z) > math.radians(165): continue
        out.append(make_valid(Polygon([q[:2] for q in rr[0]], [[q[:2] for q in r] for r in rr[1:]])).buffer(.002))
    if keep('PA', 'AM') and reach > 60: out.append(LineString([f(*q)[:2] for q in ISTHMUS]).buffer(4.2 / reach))
    return unary_union(out)

def polys(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]

def bold(g, r, min_area, clip=None, tol=.008, close=None):
    """Vereenvoudigen tot stevige vormen: smalle zeestraten dicht, sprieten weg, hoeken rond, kleine eilanden weg.
    close: tot welke breedte water dichtgaat (halve breedte), standaard gelijk aan r."""
    c = r if close is None else close
    g = g.buffer(c).buffer(-c - r).buffer(r)
    if clip: g = g.intersection(Point(0, 0).buffer(clip, 128))
    ps = [Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > min_area]) for p in polys(g) if p.area > min_area]
    return [p.simplify(tol) for p in ps]

def num(v, n):
    s = f'{v:.{n}f}'.rstrip('0').rstrip('.') if n else str(round(v))
    s = '0' if s in ('-0', '') else s
    return s.replace('0.', '.', 1) if s.startswith(('0.', '-0.')) else s

def smooth(ps, X, Y, n=1):
    """Vloeiend pad: door de middens van de lijnstukken, met de hoeken als stuurpunt."""
    s = ''
    for p in ps:
        for ring in (p.exterior, *p.interiors):
            q = list(ring.coords)[:-1]
            m = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(q, q[1:] + q[:1])]
            P = lambda a: num(X(a[0]), n) + ' ' + num(Y(a[1]), n)
            s += 'M' + P(m[-1]) + ''.join('Q' + P(a) + ' ' + P(b) for a, b in zip(q, m)) + 'Z'
    return s.replace(' -', '-')


# ---------- vaste onderdelen ----------
def pin(r, h):
    """De speld van het spel, punt op 0,0. Zelfde vorm als PIN_D in index.html. Geeft (vorm, schaduwkant rechts)."""
    a, b, c, d = num(.16 * h, 2), num(-.24 * h, 2), num(-.42 * h, 2), num(-(h - r), 2)
    return (f'M0 0C-{a} {b} -{r} {c} -{r} {d}A{r} {r} 0 0 1 {r} {d}C{r} {c} {a} {b} 0 0Z',
            f'M0 0C{a} {b} {r} {c} {r} {d}A{r} {r} 0 0 0 0 {num(-h, 2)}Z')

def pours(cx, cy, rx, ry, items):
    """De zee die over de rand loopt: ronde tongen op de zijkant. items: (x, halve breedte, lengte onder de rand)."""
    e, s = lambda x: cy + ry * math.sqrt(max(0, 1 - ((x - cx) / rx) ** 2)), ''
    N = lambda v: num(v, 2)
    for x, w, l in items:
        f = w * .8
        s += (f'M{N(x-w-f)} {N(e(x-w-f)-.8)}V{N(e(x-w-f))}Q{N(x-w)} {N(e(x-w)+.1)} {N(x-w)} {N(e(x-w)+f*1.3)}V{N(e(x)+l-w)}A{N(w)} {N(w)} 0 0 0 {N(x+w)} {N(e(x)+l-w)}'
              f'V{N(e(x+w)+f*1.3)}Q{N(x+w)} {N(e(x+w)+.1)} {N(x+w+f)} {N(e(x+w+f))}V{N(e(x+w+f)-.8)}Z')
    return s


# ---------- logo ----------
LOGO = dict(cx=32, cy=37, rx=29.5, ry=20.2, th=6.6, px=33, py=32.6, pr=9.4, ph=29)
def logo_parts():
    L = LOGO; cx, cy, rx, ry, th = (L[k] for k in ('cx', 'cy', 'rx', 'ry', 'th'))
    land = smooth(bold(world(25, -20, 100), .03, .009, .925, .009, .012), lambda x: cx + rx * x, lambda y: cy + ry * y)
    wall = lambda a, b: f'M{cx-rx} {num(cy+a,2)}V{num(cy+b,2)}A{rx} {ry} 0 0 0 {cx+rx} {num(cy+b,2)}V{num(cy+a,2)}A{rx} {ry} 0 0 1 {cx-rx} {num(cy+a,2)}Z'
    sea = pours(cx, cy, rx, ry, [(10.6, 2.5, 7.4), (17.6, 1.5, 4), (37.6, 3, 5.2), (45.2, 1.7, 8.8), (55.4, 1.5, 4.6)])
    return dict(L, land=land, wall=wall(0, th), low=wall(th * .56, th), sea=sea, pin=pin(L['pr'], L['ph']), hole=num(L['pr'] * .4, 2), hy=num(-(L['ph'] - L['pr']), 2))

def logo_svg(p, c):
    """c: kleuren (css-waarden)."""
    return (f'<path d="{p["wall"]}" fill="{c["wall"]}"/><path d="{p["low"]}" fill="#000" fill-opacity=".26"/>'
            f'<ellipse cx="{p["cx"]}" cy="{p["cy"]}" rx="{p["rx"]}" ry="{p["ry"]}" fill="{c["sea"]}"/><path d="{p["sea"]}" fill="{c["sea"]}"/>'
            f'<path d="{p["land"]}" fill="{c["wall"]}" transform="translate(0 .7)"/><path d="{p["land"]}" fill="{c["land"]}" transform="translate(0 -.9)"/>'
            f'<ellipse cx="{p["px"]+2.6}" cy="{p["py"]+.3}" rx="4.8" ry="1.7" fill="#2a0c02" fill-opacity=".42"/>'
            f'<g transform="translate({p["px"]} {p["py"]})"><path d="{p["pin"][0]}" fill="none" stroke="{c["key"]}" stroke-width="2.6" stroke-linejoin="round"/>'
            f'<path d="{p["pin"][0]}" fill="{c["pin"]}"/><path d="{p["pin"][1]}" fill="{c["shade"]}" fill-opacity="{c["sh"]}"/><circle cy="{p["hy"]}" r="{p["hole"]}" fill="{c["hole"]}"/></g>')


# ---------- werelddelen ----------
VIEWS = {'ALL': (18, -8, 104, 'laea'), 'EU': (54, 17, 25.5, 'laea'), 'AM': (8, -82, 74, 'laea'), 'AS': (38, 92, 58, 'laea'), 'OC': (-23, 151, 34, 'laea'), 'AF': (2, 18, 43, 'laea')}
def continent(k):
    la, lo, R, kind = VIEWS[k]; cx, cy, rx, ry = 12, 10.4, 11, 8.4
    X, Y = lambda x: cx + rx * x, lambda y: cy + ry * y
    own = bold(world(la, lo, R, kind, lambda c, ct: k == 'ALL' or ct == k), .033 if k != 'EU' else .026, .004, .86, .012, .012)
    s = (f'<symbol id="i-{k}" viewBox="0 0 24 24"><g stroke="none" fill="currentColor"><path opacity=".55" d="M1 10.9V13.4A11 8.4 0 0 0 23 13.4V10.9A11 8.4 0 0 1 1 10.9Z"/>'
         + f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" opacity=".2"/>')
    if k != 'ALL':
        rest = bold(world(la, lo, R, kind, lambda c, ct: ct != k), .035, .02, .86, .014)
        rest = polys(unary_union(rest).difference(unary_union(own).buffer(.05))) if rest else []
        if rest: s += f'<path opacity=".26" d="{smooth([p for p in rest if p.area > .02], X, Y)}"/>'
    return s + f'<path d="{smooth(own, X, Y)}"/></g></symbol>'


# ---------- landvormen in de modusiconen ----------
def country(code, r, min_area, x0, y0, w, h, tol=.01):
    f = [rs for c, _, rs in LAND if c == code]
    main = max(f, key=lambda rs: Polygon(rs[0]).area); cx, cy = Polygon(main[0]).centroid.coords[0]
    near = [rs for rs in f if Point(rs[0][0]).distance(Point(cx, cy)) < 14]
    P = projector(cy, cx, 10, 'laea')
    g = unary_union([make_valid(Polygon([P(*p)[:2] for p in rs[0]])) for rs in near])
    a, b, c, d = g.bounds; k = min(w / (c - a), h / (d - b))
    ps = bold(g, r, min_area, None, tol)
    return ps, (lambda x: x0 + w / 2 + (x - (a + c) / 2) * k), (lambda y: y0 + h / 2 + (y - (b + d) / 2) * k)

def m_shape():
    # Italië: de laars herkent iedereen, ook op 24 pixels
    ps, X, Y = country('IT', .012, .003, 1.6, 1.2, 20.8, 21.6); d = smooth(ps, X, Y)
    return f'<symbol id="m-shape" viewBox="0 0 24 24"><path d="{d}"/></symbol>'

def m_trace():
    # Een grens die nog niet af is: getrokken tot het potlood, de rest gestippeld
    ps, X, Y = country('FR', .022, .05, 1.8, 1.8, 18, 18, .012)
    q = [(X(x), Y(y)) for x, y in max(ps, key=lambda p: p.area).exterior.coords[:-1]]
    near = lambda x, y: min(range(len(q)), key=lambda i: math.hypot(q[i][0] - x, q[i][1] - y))
    q = q[near(13, 20):] + q[:near(13, 20)]                       # begin bij het potlood, onderaan
    if sum((b[0] - a[0]) * (b[1] + a[1]) for a, b in zip(q, q[1:] + q[:1])) > 0: q = [q[0]] + q[:0:-1]
    e = min(range(len(q)), key=lambda i: math.hypot(q[i][0] - 19.5, q[i][1] - 7))
    line = lambda a: 'M' + 'L'.join(f'{num(x,1)} {num(y,1)}' for x, y in a)
    return ('<symbol id="m-trace" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
            f'<path opacity=".5" stroke-dasharray=".1 3.3" d="{line(q[e:] + q[:1])}"/><path d="{line(q[:e + 1])}"/></g>'
            '<path d="M12.7 21.6l.9-3.7 6.2-6.2a1.5 1.5 0 0 1 2.1 0l.7.7a1.5 1.5 0 0 1 0 2.1l-6.2 6.2z"/></symbol>')


# ---------- startscherm ----------
# Noordpool in het midden, zoals op de echte plattekaart van de aarde. De zee krult over de rand.
EDGE = dict(cx=200, cy=84, rx=188, ry=66, wall=20)
def edge():
    E = EDGE; cx, cy, rx, ry, W = (E[k] for k in ('cx', 'cy', 'rx', 'ry', 'wall')); rnd = random.Random(7)
    at = lambda a, r=1.0: (cx + rx * r * math.cos(a), cy + ry * r * math.sin(a)); N = lambda v: num(v, 1)
    falls = [(34, 9, 92), (92, 14, 128), (163, 9, 88), (247, 19, 142), (318, 10, 100), (364, 8, 76)]    # x, halve breedte, lengte
    e = lambda x: cy + ry * math.sqrt(max(0, 1 - ((x - cx) / rx) ** 2))
    # Onderkant: rots die naar het midden toe dieper hangt, in twee lagen
    def rock(depth, seed, inset):
        r2, n = random.Random(seed), 15; pts = []
        for i in range(n + 1):
            u = -1 + 2 * i / n; x = cx + (rx - inset) * u
            pts.append((x, e(x) + W - 1 + (0 if i in (0, n) else depth * (1 - abs(u) ** 1.7) * (1 if i % 2 else .62) * r2.uniform(.8, 1.15) + 5)))
        return (f'M{N(cx-rx+inset)} {N(cy+W-2)}' + ''.join(f'L{N(x)} {N(y)}' for x, y in pts) + f'L{N(cx+rx-inset)} {N(cy+W-2)}Z')
    wall = lambda a, b: f'M{cx-rx} {cy+a}V{cy+b}A{rx} {ry} 0 0 0 {cx+rx} {cy+b}V{cy+a}A{rx} {ry} 0 0 1 {cx-rx} {cy+a}Z'
    fall = lambda x, w, l: (f'M{N(x-w-5)} {N(e(x-w-5)-2)}Q{N(x-w)} {N(e(x-w)+1)} {N(x-w)} {N(e(x-w)+9)}L{N(x-w*.86)} {N(e(x)+l)}H{N(x+w*.86)}L{N(x+w)} {N(e(x+w)+9)}Q{N(x+w)} {N(e(x+w)+1)} {N(x+w+5)} {N(e(x+w+5)-2)}Z')
    runs = lambda k: ''.join(f'M{N(x + w*o)} {N(e(x)+4)}V{N(e(x)+l*q)}' for x, w, l in falls for o, q in ([(-.45, .8), (.5, .66)] if k == 0 else ([(0, .9)] if w < 12 else [(-.1, .95), (.82, .5), (-.8, .55)])))
    # Lichte rand voorlangs, onderbroken waar het water valt
    def rim():
        d, on = '', False
        for i in range(181):
            x, y = at(math.pi - .05 - (math.pi - .1) * i / 180, .994)
            if any(abs(x - fx) < fw + 5 for fx, fw, _ in falls): on = False; continue
            d += f'{"L" if on else "M"}{N(x)} {N(y)}'; on = True
        return d
    use = lambda cls, dy: f'<use class="{cls}" href="#fe-land" transform="translate({cx-rx} {num(cy-ry+dy,1)}) scale({rx/100} {ry/100})"/>'
    P = projector(90, 15, 158, 'ae'); x, y, _ = P(5.3, 52.2); px, py = cx + rx * x, cy + ry * y - 3.5
    p0, p1 = pin(11, 33)
    return f'''<defs><linearGradient id="edFade" x1="0" y1=".12" x2="0" y2="1"><stop offset="0" class="ed-f0"/><stop offset="1" class="ed-f1"/></linearGradient><radialGradient id="edDeep" cx=".34" cy=".2" r=".7"><stop offset="0" class="ed-d0"/><stop offset="1" class="ed-d1"/></radialGradient></defs>
    <path class="ed-rock" d="{rock(62, 3, 14)}"/><path class="ed-rock two" d="{rock(30, 11, 5)}"/>
    <path class="ed-wall" d="{wall(0, W)}"/><path d="{wall(W*.45, W)}" fill="#000" fill-opacity=".2"/><path d="{wall(W*.78, W)}" fill="#000" fill-opacity=".2"/>
    <g class="ed-fall">{''.join(f'<path d="{fall(*f)}"/>' for f in falls)}</g>
    <path class="ed-run" d="{runs(0)}"/><path class="ed-run b" d="{runs(1)}"/>
    <ellipse class="ed-sea" cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"/><ellipse class="ed-deep" cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"/>
    <path class="ed-rim" d="{rim()}"/>
    {use('ed-shelf', 0)}{use('ed-side', 1.2)}{use('ed-side', -.6)}{use('ed-land', -3.2)}
    <g transform="translate(309 127)"><path class="ed-wake" d="M-13 5.5q-7 .8-13 4M-12 2.5q-8-.6-15 1.2"/><g class="ed-boat"><path fill="#1c1b18" d="M-9.5 0H10L6.2 5.5H-6Z"/><path fill="#fff7e6" d="M.8-1.5V-18.5C6-15 9-9 9.5-3.5Q5-1.5 .8-1.5ZM-1-1.5V-14.5C-5-11.5-7-7.5-7.5-3.5Q-4-1.5-1-1.5Z"/><path class="ed-pin" style="stroke:none" d="M-.4-19.5V-24L6-21.8Z"/></g></g>
    <ellipse cx="{N(px+5)}" cy="{N(py+.6)}" rx="8.5" ry="2.8" fill="#2a0c02" fill-opacity=".34"/>
    <g transform="translate({N(px)} {N(py)})"><g class="ed-drop"><path class="ed-pin" d="{p0}"/><path d="{p1}" fill="#000" fill-opacity=".13"/><circle class="ed-hole" cy="-22" r="4.3"/></g></g>
    '''

def topo():
    # Hoogtelijnen voor de sabotagekaarten en het podium: ringen die per stap iets van vorm veranderen, dus nooit kruisen
    out = ''
    for k in range(1, 17):
        r, u = 7.2 * k, k / 16; pts = []
        for i in range(48):
            a = 2 * math.pi * i / 48
            m = 1 + (.16 + .06 * u) * math.sin(2 * a + .6 + .7 * u) + .09 * math.sin(3 * a + 2.1 - .8 * u) + .035 * math.sin(5 * a + 1.2 * u)
            pts.append((62 + r * m * math.cos(a), 44 + r * m * 1.12 * math.sin(a)))
        mid = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(pts, pts[1:] + pts[:1])]
        out += f'M{num(mid[-1][0], 1)} {num(mid[-1][1], 1)}' + ''.join(f'Q{num(p[0], 1)} {num(p[1], 1)} {num(q[0], 1)} {num(q[1], 1)}' for p, q in zip(pts, mid)) + 'Z'
    return f'<symbol id="topo" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice"><path d="{out}"/></symbol>'

def fe_land():
    ps = bold(world(90, 15, 158, 'ae'), .011, .0022, .93, .005)
    return f'<path id="fe-land" d="{smooth(ps, lambda x: 100 + 100 * x, lambda y: 100 + 100 * y)}"/>'


# ---------- schrijven ----------
def main():
    p, html = logo_parts(), (ROOT / 'index.html').read_text()
    def put(pattern, new):
        nonlocal html
        html, n = re.subn(pattern, lambda _: new, html, count=1, flags=re.S)
        if n != 1: raise SystemExit('niet gevonden in index.html: ' + pattern[:60])
    css = dict(wall='var(--acc-edge)', sea='var(--acc)', land='var(--land)', pin='currentColor', key='var(--lg-key,var(--acc-edge))', shade='#000', sh='.1', hole='var(--acc)')
    put(r'<symbol id="logo".*?</symbol>', f'<symbol id="logo" viewBox="0 0 64 66">{logo_svg(p, css)}</symbol>')
    for k in VIEWS: put(rf'<symbol id="i-{k}".*?</symbol>', continent(k))
    put(r'<symbol id="m-shape".*?</symbol>', m_shape())
    put(r'<symbol id="m-trace".*?</symbol>', m_trace())
    put(r'<path id="fe-land"[^>]*/>', fe_land())
    put(r'<symbol id="topo".*?</symbol>', topo())
    put(r'<!-- art:edge -->.*?<!-- /art:edge -->', '<!-- art:edge -->' + edge() + '<!-- /art:edge -->')
    (ROOT / 'index.html').write_text(html)

    # App-iconen: vaste kleuren, donkere tegel met een zachte gloed achter de schijf
    c = dict(wall='#7d260b', sea='#e04f1f', land='#ffeadd', pin='#fffdf9', key='#54190a', shade='#7d260b', sh='.16', hole='#e04f1f')
    def app(scale, round_):
        s = 512 / 64 * scale; tx, ty = 256 - 32 * s, 256 - 33.4 * s
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><radialGradient id="g" cx=".5" cy=".46" r=".62"><stop offset="0" stop-color="#2d3539"/><stop offset="1" stop-color="#131618"/></radialGradient></defs>'
                f'<rect width="512" height="512" rx="{round_}" fill="url(#g)"/><ellipse cx="256" cy="{num(ty+58*s,1)}" rx="{num(25*s,1)}" ry="{num(5.4*s,1)}" fill="#000" fill-opacity=".34"/>'
                f'<g transform="translate({num(tx,1)} {num(ty,1)}) scale({num(s,3)})">{logo_svg(p, c)}</g></svg>')
    import cairosvg
    ic = ROOT / 'icons'
    (ic / 'icon.svg').write_text(app(.88, 112))
    for name, size, svg in (('icon-180', 180, app(.84, 0)), ('icon-192', 192, app(.88, 112)), ('icon-512', 512, app(.88, 112)), ('icon-maskable-512', 512, app(.68, 0))):
        cairosvg.svg2png(bytestring=svg.encode(), write_to=str(ic / f'{name}.png'), output_width=size, output_height=size)

if __name__ == '__main__': main()
