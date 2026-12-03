#!/usr/bin/env python3
"""Maakt data/cities.json voor Capital Drop uit Natural Earth (publiek domein).

Bron: ne_10m_populated_places.geojson
  https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_populated_places.geojson

Gebruik: python3 tools/build-cities.py pad/naar/ne_10m_populated_places.geojson

Er staat hier geen oordeel over welke stad moeilijk is: we bewaren alleen de ruwe gegevens
(inwoners, kaartrang van Natural Earth, hoofdstad of niet). Het spel rekent daar zelf mee (zie dropFame in index.html).

Per stad: [naam_en, naam_nl of 0, lat, lng, landcode, inwoners, kaartrang 0..10, soort]
  soort: 2 = hoofdstad van het land, 1 = hoofdstad van een deelgebied, 0 = overig
"""
import json, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(sys.argv[1], encoding='utf-8'))
countries = json.load(open(os.path.join(ROOT, 'data', 'countries.json'), encoding='utf-8'))
geo = {f['properties']['c'] for f in json.load(open(os.path.join(ROOT, 'data', 'countries.geojson'), encoding='utf-8'))['features']}

# Natural Earth geeft een paar gebieden geen ISO-code: die halen we uit de drieletterige code.
A3 = {'KOS': 'XK', 'NOR': 'NO', 'FRA': 'FR', 'PSX': 'PS', 'SAH': 'EH', 'SDS': 'SS'}
KIND = {'Admin-0 capital': 2, 'Admin-0 capital alt': 2, 'Admin-1 capital': 1, 'Admin-1 region capital': 1, 'Admin-0 region capital': 1,
        'Populated place': 0, 'Populated Place': 0}

out, skipped, seen = [], {}, set()
for f in src['features']:
    p = f['properties']
    kind = KIND.get(p['FEATURECLA'])
    code = p['ISO_A2'] if p['ISO_A2'] in countries else A3.get(p['ADM0_A3'])
    en = (p['NAME_EN'] or p['NAME'] or '').strip()
    why = None
    if kind is None: why = 'soort'
    elif code not in countries or code not in geo: why = 'land ' + str(p['ADM0_A3'])
    elif not en: why = 'naam'
    elif not p['POP_MAX'] or p['POP_MAX'] <= 0: why = 'inwoners'
    if why:
        skipped[why] = skipped.get(why, 0) + 1
        continue
    lng, lat = f['geometry']['coordinates'][:2]
    nl = (p['NAME_NL'] or '').strip()
    out.append([en, nl if nl and nl != en else 0, round(lat, 3), round(lng, 3), code, int(p['POP_MAX']), int(p['SCALERANK']), kind])

out.sort(key=lambda c: -c[5])   # zelfde naam in hetzelfde land: de grootste blijft
uniq = []
for c in out:
    k = (c[0].lower(), c[4])
    if k in seen: continue
    seen.add(k); uniq.append(c)

with open(os.path.join(ROOT, 'data', 'cities.json'), 'w', encoding='utf-8') as fh:
    json.dump(uniq, fh, ensure_ascii=False, separators=(',', ':'))
print(len(uniq), 'steden,', len({c[4] for c in uniq}), 'landen. Overgeslagen:', skipped, file=sys.stderr)
