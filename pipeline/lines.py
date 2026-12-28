"""All stops of every route, from the first to the last, also those outside the map: the bus ride shows the whole line, as a metro car does.
Reads the board's routes (public/data/gldani.json) and raw/lines.json, which is fetched here when it is not there. Writes public/data/lines.json."""
import json, os, re, sys, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.environ.get('RAW') or os.path.join(HERE, 'raw'); DATA = os.path.join(HERE, '..', 'public', 'data')
Q = '[out:json][timeout:180];relation["type"="route"]["route"~"bus|minibus|share_taxi|trolleybus"](41.7880,44.8060,41.8330,44.8480)->.r;.r out body;node(r.r);out body;'
# English names that OpenStreetMap does not have yet
EN = {'ალექსანდრე ყაზბეგის გამზირი': 'Alexander Kazbegi Avenue', 'ანაპის 414-ე დივიზიის ქუჩა': 'Anapa 414th Division Street', 'ანგია ბოჭორიშვილის ქუჩა': 'Angia Bochorishvili Street', 'ბაზალეთის ქუჩა': 'Bazaleti Street', 'ბროწეულის მოედანი': 'Pomegranate Square', 'გეგეშიძის ბაღი (ზაქარია ფალიაშვილის ქ. #33ა მოპირდაპირედ)': 'Gegeshidze Garden', 'გიორგი ტოვსტონოგოვის ქუჩა': 'Giorgi Tovstonogov Street',
      'გლდანი IV მ/რ, კორპ #105': 'Gldani, IV microdistrict, block 105', 'გურამ ქუთათელაძის ქუჩა': 'Guram Kutateladze Street', 'დავით აღმაშენებლის ხეივანი #264': 'Davit Aghmashenebeli Alley #264', 'დავით გურამიშვილის გამზირი #154': 'Davit Guramishvili Avenue #154', 'დავით ნიშნიანიძის ქუჩა': 'Davit Nishnianidze Street', 'დავით სარაჯიშვილის ქუჩა #12': 'Davit Sarajishvili Street #12', 'დავით ჯაბიძის ქუჩა': 'Davit Jabidze Street',
      'ექსპერტიზის ეროვნული ბიურო': 'National Forensics Bureau', 'ვასო გოძიაშვილის ბაღი': 'Vaso Godziashvili Garden', 'ზღვის უბანი III მ/რ I კვარტალი #20': 'Zghvis Ubani, III microdistrict, quarter I #20', 'ზღვის უბანი Xა კვარტალი': 'Zghvis Ubani, quarter Xa', 'ზღვის უბნის IV მ/რ კორპუსი #4-ის მიმდებარედ': 'Zghvis Ubani, IV microdistrict, by block 4', 'ზღვის უბნის XI მ/რ I კვარტალი': 'Zghvis Ubani, XI microdistrict, quarter I',
      'ზღვის უბნის XI მ/რ II კვარტალი': 'Zghvis Ubani, XI microdistrict, quarter II', 'ზღვის უბნის XI მ/რ III კვარტალი': 'Zghvis Ubani, XI microdistrict, quarter III', 'თბილისის ზღვის ასახვევი': 'Turn to the Tbilisi Sea', 'თორნიკე ერისთავის ქუჩა #2': 'Tornike Eristavi Street #2', 'ია კარგარეთელის ქუჩა': 'Ia Kargareteli Street', 'ივანე ტურგენევის ქუჩა': 'Ivan Turgenev Street', 'ილია ვეკუას ქუჩა #42': 'Ilia Vekua Street #42',
      'იური გაგარინის ქუჩა #24': 'Yuri Gagarin Street #24', 'კლარა კვეესის და თეთრი ტბის კვეთა': 'Klara Kveesi and Tetri Tba crossing', 'კონსტანტინე სტანისლავსკის ქუჩა': 'Konstantin Stanislavski Street', 'კოტე მარჯანიშვილის ქუჩა': 'Kote Marjanishvili Street', 'ლერი ლაგურაშვილის ქ. #5': 'Leri Lagurashvili Street #5', 'ლიბანის ქუჩა #118 სკოლა': 'Libani Street, School #118', 'მ/ს "წერეთელი"': 'M/S Tsereteli', 'მ/ს სარაჯიშვილი': 'M/S Sarajishvili',
      'მ/ს წერეთელი': 'M/S Tsereteli', 'მერაბ ალექსიძის ქუჩა': 'Merab Aleksidze Street', 'მიხეილ წინამძღვრიშვილის ქუჩა #130': 'Mikheil Tsinamdzghvrishvili Street #130', 'რამაზ შენგელიას ქუჩა': 'Ramaz Shengelia Street', 'რაჟდენ გვეტაძის ქუჩა': 'Razhden Gvetadze Street', 'სარკინიგზო ტრანსპორტის კოლეჯი': 'Railway Transport College', 'სპორტის უნივერსიტეტი': 'Sports University', 'შემოსავლების სამსახური': 'Revenue Service',
      'წინამძღვრიშვილის ქუჩა #137-ის მიმდებარედ': 'Tsinamdzghvrishvili Street, by #137', 'წყალტუბოს ქუჩა': 'Tskaltubo Street', 'ჯავახიშვილის #69': 'Javakhishvili Street #69',
      '9 მარტის ბაღი': '9 March Garden', 'გიორგი ლეონიძის ბაღი': 'Giorgi Leonidze Garden', 'გლდანის პროფესიული მომზადების ცენტრი': 'Gldani Vocational Training Centre', 'დედაენის ბაღი': 'Dedaena Garden', 'ზაარბრიუკენის მოედანი': 'Saarbruecken Square', 'თბილისის კლასიკური გიმნაზია': 'Tbilisi Classical Gymnasium', 'იუსტიციის სახლი': 'Public Service Hall', 'მ/ს "გურამიშვილი"': 'M/S Guramishvili',
      'მ/ს "ნაძალადევი"': 'M/S Nadzaladevi', 'მ/ს "სარაჯიშვილი"': 'M/S Sarajishvili', 'მ/ს "ღრმაღელე"': 'M/S Ghrmaghele', 'ქერჩის ქუჩა #18': 'Kerchi Street #18', 'სოფ. გლდანი': 'Gldani Village'}
METRO = re.compile(r'^(მ/ს|მეტრო სადგური|M/S|Metro Station)\s*"?|"$|\s+(Metro )?Station$')

def lines():
    f = os.path.join(RAW, 'lines.json')
    if not os.path.exists(f): from fetch import get; open(f, 'wb').write(get('https://overpass.kumi.systems/api/interpreter', urllib.parse.urlencode({'data': Q}).encode()))
    E = json.load(open(f))['elements']; board = json.load(open(os.path.join(DATA, 'gldani.json'))); ids = [s[0] for s in board['stops']]
    name = lambda t: t.get('name:ka') or t.get('name'); N = {e['id']: (e, e.get('tags', {})) for e in E if e['type'] == 'node' and name(e.get('tags', {}))}; twin = {}
    for e, t in N.values():
        if t.get('name:en'): twin.setdefault(name(t), t['name:en'])
    stops, at = [], {}
    def stop(i, ka, en, lon, lat):
        if i in at: return at[i]
        metro = ka.startswith(('მ/ს', 'მეტრო სადგური')); tidy = lambda s: METRO.sub('', METRO.sub('', s)).strip() if metro else s.strip(); at[i] = len(stops); stops.append([i, tidy(ka), tidy(en), round(lon, 5), round(lat, 5), int(metro)]); return at[i]
    def of(rel): return [N[m['ref']] for m in rel['members'] if m['type'] == 'node' and m['ref'] in N]
    rels, out, miss = [e for e in E if e['type'] == 'relation'], [], set(); more = {r['ref']: [] for r in json.load(open(os.path.join(HERE, 'ttc_routes.json')))}
    for r in json.load(open(os.path.join(HERE, 'ttc_routes.json'))): more[r['ref']].append(r)
    for r in board['routes']:
        want = [ids[k] for k in r['stops'] if ids[k]]; share = lambda have: sum(1 for i in want if i in have) - .01 * abs(len(have & set(ids)) - len(want))
        c = [([(t.get('gtfs:stop_id') or f"n{e['id']}", name(t), t.get('name:en') or twin.get(name(t)) or EN.get(name(t), ''), e['lon'], e['lat']) for e, t in of(q)], q['tags']) for q in rels if q['tags'].get('ref') == r['ref']]
        c += [([(s[0], s[1], twin.get(s[1]) or EN.get(s[1], ''), s[2], s[3]) for s in q['stops']], {'to': q['b']}) for q in more.get(r['ref'], []) if not c]
        c = [q for q in c if len(q[0]) > 1 and share({s[0] for s in q[0]}) >= len(want) * .8]
        if not c: print('no full line for', r['ref'], r['a'], r['b']); continue
        L, t = max(c, key=lambda q: (share({s[0] for s in q[0]}), (q[1].get('to') or '') == r['b'], (q[1].get('from') or '') == r['a'])); L = [s for k, s in enumerate(L) if not k or s[0] != L[k - 1][0]]
        miss |= {s[1] for s in L if not s[2]}; en = (t.get('name:en') or '').partition('→')[2].strip(); en = en if re.search('[A-Za-z]', en) and not re.search('[ა-ჰ]', en) else ''
        to = t.get('to') or r['b'] or L[-1][1]; to = L[-1][1] if to == L[0][1] else to; to = [to, L[-1][2] if to == L[-1][1] else next((s[2] for s in L if s[1] == to), EN.get(to) or en or L[-1][2])]; metro = to[0].startswith(('მ/ს', 'მეტრო სადგური')); out.append(dict(ref=r['ref'], to=[METRO.sub('', METRO.sub('', q)).strip() if metro else q for q in to] + [int(metro)], s=[stop(*s) for s in L]))
    json.dump(dict(stops=stops, lines=out), open(os.path.join(DATA, 'lines.json'), 'w'), ensure_ascii=False, separators=(',', ':')); print(len(out), 'lines of', len(board['routes']), 'with', len(stops), 'stops; without an English name:', sorted(miss))

if __name__ == '__main__': lines()
