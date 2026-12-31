# The small photos of the goods in the box over the supermarket Fresco: public/photos/shop/<name>.webp, 112 px.
# Every one is openly licensed: files of Wikimedia Commons, or product photos of Open Food Facts and Open Products Facts (CC BY-SA 3.0).
# Who made each and under which licence stands in "photos" of public/data/fresco.json, which the box shows. A row there names its photo last.
# Where no free photo of the very brand was found, one of the same kind of goods stands in. Run: python3 pipeline/shop_photos.py [names]
import io, json, sys, time, urllib.parse, urllib.request
from PIL import Image
OUT, N, UA = 'public/photos/shop/', 112, {'User-Agent': 'gldani-map/1.0'}
# name: (file on Commons or address of the photo, None or where to cut: centre x, centre y, side as a part of the shorter edge)
CUT = {
    'mandarins': ('Mandarins - whole and halved.jpg', (0.26, 0.55, 1)),
    'oranges': ('Orange-Fruit-Pieces.jpg', None),
    'pineapple': ('Ananas 01.JPG', (0.5, 0.45, 0.95)),
    'cherry-tomatoes': ('Tomates cerises Luc Viatour.jpg', (0.53, 0.5, 1)),
    'pumpkin-georgian': ('Musquee de Provence.jpg', None),
    'kekhura-apples': ('Red Apple.jpg', None),
    'bananas': ('Bananas white background DS.jpg', None),
    'potatoes-georgian': ('Potatoes.jpg', (0.5, 0.5, 0.8)),
    'onions-georgian': ('Onion on White.JPG', (0.5, 0.5, 1.05)),
    'fresh-chicken-mtsvane-kvekana': ('Defeathered chicken.jpg', (0.5, 0.62, 1)),
    'minced-beef': ('Hackfleisch-1.jpg', None),
    'pork-basturma': ('Shashlik made of pork.jpg', (0.5, 0.4, 0.75)),
    'fresh-kupati-sausage': ('Salsiccia Italian pork sausage.jpg', None),
    'georgian-suckling-pig': ('Madrid - Mercado de la Cebada4.jpg', (0.86, 0.7, 0.42)),
    'fresh-kebab': ('Orkh-Oruq.jpg', None),
    'fresh-schnitzel': ('Milanesa.jpg', None),
    'duck-frozen': ('Duck-roasted.jpg', None),
    'fresh-abkhazura': ('Frikadeller.jpg', (0.4, 0.5, 0.85)),
    'mixed-meat-cutlet': ('Kotleta.JPG', None),
    'beef-pelmeni-miratorg': ('Pelmeni Russian.jpg', None),
    'fresh-trout': ('Rainbow-trout-in-market.jpg', None),
    'salmon-cleaned': ('Salmon Fish.JPG', None),
    'salmon-caviar': ('Lachskaviar, Salmon roe, Red caviar, Красная икра 003.JPG', None),
    'red-caviar-umali': ('Caviar spoons.jpg', (0.3, 0.68, 0.62)),
    'salmon-caviar-russkoe-more': ('Salmon caviar.jpg', None),
    'eggs': ('6-Pack-Chicken-Eggs.jpg', None),
    'natural-sulguni': ('Sulguni slice.JPG', (0.5, 0.5, 1.25)),
    'factory-cheese': ('Selection Rolf Beeler Emmental.jpg', (0.5, 0.55, 1.05)),
    'curd-6-santino': ('Skimmed milk quark on spoon.jpg', None),
    'alpine-cheese-45-sanebo': ('Emmental de Savoie.jpg', (0.55, 0.6, 0.8)),
    'lactose-free-cheese-oltermanni': ('https://images.openfoodfacts.org/images/products/640/843/034/0538/front_fi.20.400.jpg', None),
    'milk-3-2-sante': ('Glass of Milk (33657535532).jpg', None),
    'matsoni-3-2-sante': ('https://images.openfoodfacts.org/images/products/486/005/100/4237/front_en.11.400.jpg', None),
    'sour-cream-sante': ('Napolact Gospodar Cream.JPG', None),
    'coconut-cake-slice': ('A slice of coconut cake.jpg', None),
    'chocolate-chip-cookie': ('Choco chip cookie.png', None),
    'meringue-cake-20-cm': ('Pavlova dessert.JPG', None),
    'vegan-banana-mousse': ('Lemon mousse with peach compote (4455679740).jpg', (0.5, 0.68, 0.85)),
    'churchkhela-with-walnuts': ('Kakheti, Georgia — Churchkhela.jpg', None),
    'white-bread-karto': ('White bread.jpg', None),
    'lavash-mamapapuri': ('LAVASH - ԼԱՎԱՇ.JPG', None),
    'borodinsky-rye-bread': ('Borodinskii bread.jpg', None),
    'honey-spring-or-linden': ('Runny hunny.jpg', None),
    'walnuts-grade-1': ('4 walnut kernels.jpg', None),
    'green-olives-coopoliva': ('https://images.openfoodfacts.org/images/products/841/052/200/0891/front_en.3.400.jpg', (0.55, 0.5, 1)),
    'crisps-sour-cream-and': ('https://images.openfoodfacts.org/images/products/607/900/019/9636/front_en.3.400.jpg', None),
    'sugar-agara': ('A Bowl of Sugar 2.jpg', None),
    'wheat-flour-makfa': ('All-Purpose Flour (4107895947).jpg', None),
    'rice': ('Rice p1160004.jpg', None),
    'sunflower-oil-oleina': ('https://images.openfoodfacts.org/images/products/482/000/111/5567/front_uk.21.400.jpg', (0.5, 0.42, 1)),
    'salt': ('Salt shaker on white background.jpg', None),
    'black-tea-gurieli-25': ('Tea bags.jpg', None),
    'nabeghlavi-mineral-water': ('ნაბეღლავი.jpg', (0.62, 0.45, 0.85)),
    'coca-cola-or-fanta': ('https://images.openfoodfacts.org/images/products/544/900/005/4227/front_en.563.400.jpg', (0.5, 0.45, 1.5)),
    'borjomi-mineral-water': ('0.5 GL Borjomi Glass Bottle.jpg', None),
    'peach-juice-cappy-pulpy': ('https://images.openfoodfacts.org/images/products/544/900/014/7042/front_en.39.400.jpg', (0.5, 0.45, 1.6)),
    'bagrationi-brut': ('Glass of champagne.jpg', None),
    'bagrationi-semi-sweet': ('Blanquette de Limoux II.jpg', None),
    'bagrationi-ros': ('Semi Seco rosado cava.jpg', (0.22, 0.5, 0.5)),
    'dugladze-brut': ("Crémant d'Alsace Ziegler with glass.jpg", (0.76, 0.6, 0.5)),
    'dugladze-semi-dry-white': ('Moet and glass.jpg', (0.72, 0.45, 0.5)),
    'prosecco-baglietti': ('Prosecco di Conegliano bottle and glass.jpg', None),
    'prosecco-ros-baglietti': ('Pink moscato Asti.jpg', (0.2, 0.5, 0.5)),
    'cipriani-moscato': ('Asti wine.jpg', (0.7, 0.4, 0.7)),
    'martini-bianco-vermouth': ('https://images.openfoodfacts.org/images/products/501/067/792/5006/front_it.33.400.jpg', (0.5, 0.66, 1.3)),
    'askaneli-xo-brandy': ('Cognac glass.jpg', None),
    'askaneli-v-s-brandy': ('Cognac glass - tulip shaped.JPG', None),
    'georgian-legend-xo10-brandy': ('Vegu cognac boutrand biron 70s 2010.jpg', (0.5, 0.62, 0.8)),
    'jim-beam-bourbon': ('https://images.openfoodfacts.org/images/products/008/068/600/2123/front_en.3.400.jpg', (0.5, 0.55, 1.25)),
    'bushmills-whiskey': ('https://images.openfoodfacts.org/images/products/501/010/391/7087/front_en.5.400.jpg', (0.5, 0.45, 1.25)),
    'glen-moray-whisky': ('Glass of whisky.jpg', (0.5, 0.55, 1.1)),
    'chivas-regal-whisky-12': ('Chivas image for wikipedia.jpg', None),
    'johnnie-walker-black-label': ('Johnnie Walker Black Label.jpg', None),
    'glenfiddich-whisky-12-years': ('https://images.openfoodfacts.org/images/products/501/032/700/0176/front_en.33.400.jpg', (0.5, 0.5, 1.4)),
    'absolut-vodka': ('Absolut vodka bottle.png', None),
    'danzka-vodka': ('DANZKA Vodka.jpg', None),
    'koskenkorva-vodka': ('Koskenkorvan Viina.jpg', None),
    'mildiani-chocolate-liqueur': ('Edmond Briottet Creme de Cacao Brun Liqueur (14680228318).jpg', None),
    'washing-powder-savex-color': ('https://images.openproductsfacts.org/images/products/380/002/404/8173/front_ro.12.400.jpg', None),
    'washing-gel-savex-white': ('https://images.openproductsfacts.org/images/products/380/002/404/8173/front_ro.12.400.jpg', (0.5, 0.5, 0.8)),
    'washing-powder-ariel': ('https://images.openproductsfacts.org/images/products/800/184/169/9356/front_en.5.400.jpg', None),
    'washing-liquid-perwoll': ('https://images.openproductsfacts.org/images/products/401/500/097/3281/front_de.5.400.jpg', (0.5, 0.5, 1.35)),
    'toilet-paper-selpak-3': ('Toiletpapier (Gobran111).jpg', None),
    'surface-wipes-prowipe': ('Антистатические салфетки.jpg', None),
    'ironing-board-vileda': ('Buegelbrett (fcm).jpg', None),
    'christmas-tree-150-cm': ('A1 Christmas Tree photo.jpg', None),
    'christmas-tree-180-cm': ('Christmas Tree at Home.jpg', None),
    'snowy-christmas-tree-210': ('White Christmas tree.jpg', (0.5, 0.5, 1.5)),
    'santa-figure-45-cm': ('Weihnachtsmann.jpg', (0.5, 0.36, 1)),
}


def get(url):
    for i in range(8):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception as e:
            print(url, e); time.sleep(4 + 2 * i)
    raise SystemExit(f"no answer: {url}")


def cut(im, c):
    if im.mode != "RGB":
        im = im.convert("RGBA"); b = Image.new("RGBA", im.size, "white"); b.alpha_composite(im); im = b.convert("RGB")
    w, h = im.size; cx, cy, k = c or (.5, .5, 1); a = min(w, h) * k; x, y = cx * w - a / 2, cy * h - a / 2
    if a > w or a > h:  # wider than the photo: its own background goes on
        b = Image.new("RGB", (int(max(a, w)), int(max(a, h))), im.getpixel((2, 2))); b.paste(im, ((b.width - w) // 2, (b.height - h) // 2)); im = b; x, y = cx * im.width - a / 2, y + (b.height - h) / 2
    x, y = max(0, min(x, im.width - a)), max(0, min(y, im.height - a)); return im.resize((N, N), Image.LANCZOS, box=(x, y, min(im.width, x + a), min(im.height, y + a)))


for name, (src, c) in CUT.items():
    if len(sys.argv) > 1 and name not in sys.argv[1:]:
        continue
    url = src if src.startswith("http") else "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(src) + "?width=500"
    cut(Image.open(io.BytesIO(get(url))), c).save(f"{OUT}{name}.webp", quality=80, method=6); print(name); time.sleep(1)
