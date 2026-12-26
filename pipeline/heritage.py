"""Heritage of old Gldani from the state register (CC0, nsdi.gov.ge records 257 and 202): the page in the district panel and the church that stands inside the frame.

The texts are short retellings of the register. Settlements and burial grounds never get coordinates here: an exact point invites digging.
Run alone it adds the set to public/data as it stands; enrich.py calls add() at its end."""
import json, os
from common import HERE, to_board
OUT = os.path.join(HERE, '..', 'public', 'data')
SRC = {'title': 'Immovable cultural heritage monuments and objects (National Spatial Data Infrastructure, records 257 and 202), read 2026-12-26', 'url': 'https://nsdi.gov.ge/ka/catalog/list', 'licence': 'CC0 1.0', 'attribution': 'National Agency for Cultural Heritage Preservation of Georgia'}
RUIN = 'heritage-20087'
CHURCHES = [
    dict(id=20087, place=RUIN, ka='ღვთისმშობლის ეკლესია', en='Church of the Mother of God', when_ka='VIII–IX საუკუნეები', when_en='8th–9th century', text_ka='პატარა დარბაზული ეკლესია, 5.9 × 4.5 მ, ნაგებია რიყის ქვითა და ქვიშაქვით. სრული სიმაღლით მხოლოდ აღმოსავლეთის კედელი დგას.', text_en='A small single-nave church, 5.9 × 4.5 m, of river stone and sandstone. Only the east wall still stands to its full height.'),
    dict(id=5061, monument=True, ka='წმ. გრიგოლ ღვთისმეტყველის ეკლესია', en='Church of St Gregory the Theologian', when_ka='IX–X საუკუნეები', when_en='9th–10th century', text_ka='სამეკლესიანი ბაზილიკა სოფელ გლდანის ჩრდილოეთით, ძველ სასაფლაოზე, 11.1 × 10.7 მ. ნაგებია ქვიშაქვის თანაბარი კვადრებით. კონტრფორსები XVIII–XIX საუკუნეებში მიაშენეს.', text_en='A triple-church basilica in the old cemetery north of Gldani village, 11.1 × 10.7 m, of even sandstone blocks. The buttresses were added in the 18th–19th century.'),
    dict(id=10510, ka='სომხური ეკლესია', en='Armenian church', when_ka='XIX საუკუნე', when_en='19th century', text_ka='დარბაზული ეკლესია სოფელ გლდანის დასავლეთ განაპირას, სასაფლაოზე, 7.7 × 6.1 მ. ნაგებია ქვიშაქვითა და აგურით.', text_en='A single-nave church in the cemetery on the western edge of Gldani village, 7.7 × 6.1 m, of sandstone and brick.'),
]
SITES = [
    dict(id=20099, ka='ნამოსახლარი გორაზე', en='Hilltop settlement', when_ka='გვიანი ბრინჯაო, ადრეული რკინა', when_en='Late Bronze, Early Iron Age', text_ka='დაახლოებით 2 ჰექტრის გორა, სადაც ნაპოვნია ორნამენტიანი თიხის ჭურჭლის ნატეხები და რიყის ქვის კედლის ნაშთები.', text_en='A hill of about 2 hectares with ornamented pottery and traces of river stone walls.'),
    dict(id=20100, ka='ნამოსახლარი დიდვაკე', en='Didvake settlement', when_ka='გვიანი ბრინჯაო, ადრეული რკინა', when_en='Late Bronze, Early Iron Age', text_ka='ცალკე მდგომი გორა, 0.5 ჰექტარი. ზედაპირზე ბევრია შავად და ნაცრისფრად გამომწვარი თიხის ჭურჭლის ნატეხი.', text_en='A lone hill of 0.5 hectares, its surface full of black and grey pottery.'),
    dict(id=20103, ka='ნამოსახლარი საყდრისფერდი', en='Sakdrisperdi settlement', when_ka='გვიანი ბრინჯაო, ადრეული რკინა, შუა საუკუნეები', when_en='Late Bronze, Early Iron and Middle Ages', text_ka='ნასახლარი და სამაროვანი: სქელი ნახშიროვანი ფენა და ქვაყუთები.', text_en='A settlement with its burial ground: a thick layer of ash and charcoal, and stone cists.'),
    dict(id=24725, ka='საბატონოს სამაროვანი', en='Sabatono burial ground', when_ka='ძვ. წ. XIII–XII საუკუნეები', when_en='13th–12th century BC', text_ka='1978 წელს გაითხარა ხუთი ორმოსამარხი ქვაყრილით. თითოში თითო ადამიანი იყო დაკრძალული, კიდურებმოხრილი.', text_en='Five pit graves under stone heaps were dug in 1978, each with one person buried with bent limbs.'),
    dict(id=47716, ka='გლდანის სამაროვანი', en='Gldani burial ground', when_ka='V–VII საუკუნეები', when_en='5th–7th century', text_ka='2025 წელს შეისწავლეს 13 საოჯახო ქვაყუთი, თითოში სამიდან ექვსამდე ადამიანით. იპოვეს სამაჯურები, ბეჭდები, საყურეები, მძივები, ეჟვნები და ნიჟარები.', text_en='Thirteen family stone cists were studied in 2025, with three to six people in each. The finds include bracelets, rings, earrings, beads, small bells and shells.'),
    dict(id=20101, ka='ნამოსახლარი კლდისთავი', en='Kldistavi settlement', when_ka='ადრეული შუა საუკუნეები', when_en='Early Middle Ages', text_ka='რიყისა და ნატეხი ქვის კედლების ნანგრევები და თიხის ჭურჭლის ნატეხები.', text_en='Ruined walls of river and broken stone, and pottery.'),
    dict(id=20107, ka='ნასოფლარი პატარა მანიანი', en='Patara Maniani, a lost village', when_ka='ადრეული შუა საუკუნეები', when_en='Early Middle Ages', text_ka='ტყით დაფარული ნასოფლარი, სადაც სახლების ადგილები დღესაც ეტყობა მიწას.', text_en='A village site under forest, where the places of the houses can still be seen in the ground.'),
    dict(id=26510, ka='გლდანი-ჯოხთანისხევის ნასოფლარი', en='Gldani-Jokhtaniskhevi, a lost village', when_ka='XII–XIV საუკუნეები', when_en='12th–14th century', text_ka='ტერასული სოფელი, რომლის 1 268 მ² გაითხარა: 25 ნაგებობა, 20-მდე თონე, ქვევრი და ვაზის წიპწა, წითელი საღებავით დახატული ირემი და შვიდი სპილენძის მონეტა, მათ შორის რუსუდანის დროის, 1227 წლისა.', text_en='A terraced village, 1,268 m² of it excavated: 25 buildings, about 20 bread ovens, a wine jar and grape pips, a deer drawn in red paint, and seven copper coins, two of them struck in 1227 under Queen Rusudan.'),
    dict(id=20093, ka='ნამოსახლარი გზის პირას', en='Roadside settlement', when_ka='შუა საუკუნეები', when_en='Middle Ages', text_ka='გზის ჭრილში გამოჩნდა ნახშირისა და ნაცრის ფენა და წითლად გამომწვარი თიხის წყალსადენი მილი.', text_en='A road cutting showed a layer of charcoal and ash, and a water pipe of red fired clay.'),
    dict(id=20105, ka='ნასოფლარი ზედავაკე', en='Zedavake, a lost village', when_ka='შუა საუკუნეები', when_en='Middle Ages', text_ka='ნასოფლარი, რომელიც ახლა მცენარეებითაა დაფარული.', text_en='A village site, now overgrown.'),
    dict(id=20110, ka='სამაროვანი კალოებში', en='Kaloebi burial ground', when_ka='შუა საუკუნეები', when_en='Middle Ages', text_ka='ქვის ბრტყელი ფილებით ნაგები ქვაყუთები, დამხრობილი აღმოსავლეთიდან დასავლეთისკენ.', text_en='Cists of flat stone slabs, laid from east to west.'),
    dict(id=20113, ka='ყორღანი', en='Kurgan', when_ka='თარიღი დაუდგენელია', when_en='Not dated', text_ka='ქვის დიდი სამარხი ყორღანი, დიამეტრი 54 მ, სიმაღლე 5 მ.', text_en='A large burial mound of stone, 54 m across and 5 m high.'),
]
AT = (44.82782, 41.820267)  # the register's own point for the church inside the frame, marked there as exact

def add():
    def load(n): return json.load(open(f'{OUT}/{n}.json', encoding='utf-8'))
    def save(n, o): open(f'{OUT}/{n}.json', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
    d, p, s = load('district'), load('places'), load('sources'); d['heritage'] = dict(src='nsdi_heritage', churches=CHURCHES, sites=SITES); s['nsdi_heritage'] = SRC
    c = CHURCHES[0]; x, y = (round(float(v), 1) for v in to_board(*AT)); p['p'] = [q for q in p['p'] if q['id'] != RUIN] + [dict(cat='sight', sub='church ruin', ka=c['ka'], en=c['en'], id=RUIN, x=x, y=y, src=['nsdi_heritage'], checked='2026-12-26')]
    save('district', d); save('places', p); save('sources', s); print('heritage', len(CHURCHES), 'churches,', len(SITES), 'sites')

if __name__ == '__main__': add()
