"""Playgrounds that OpenStreetMap does not have, or has in the wrong place: the map shows them (src/rows), so the distances to a playground must know them too.

Run alone it adds them to public/data as it stands; enrich.py calls add() at its end. at: the middle of the coloured ground, the same numbers as in src/rows.
pos_c: crowns hide the ground on the satellite pictures, so the place is good to some tens of metres only. sat: nobody tells of a playground there, it was recognised by its coloured
rubber and by what stands on it. The card and the mark say both. Squares for which there is only a plan or a report without a place that could be found (III, blocks 3ა and 3ბ) are left out."""
import json, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')
SRC = {
    'esri': {'title': 'Satellite pictures (Esri World Imagery and Wayback, 2022 to 2026): colour and form of small roofs, trees in gardens, graveyards, new playgrounds; the pictures are not on the map', 'url': 'https://livingatlas.arcgis.com/wayback/', 'licence': 'vector data may be made from it, facts cited', 'attribution': 'Esri, Maxar, Earthstar Geographics'},
    'primetime_md1': {'title': 'სკვერი I მიკრორაიონში, კორპუსები 17, 18 და 20 (Primetime, 11.06.2024)', 'url': 'https://primetime.ge/news/dedakalaki/gldanis-i-mikroraionis-n17-18-20-korpusebtan-skveri-moetsyo', 'licence': 'facts cited'},
    'news2020_md2': {'title': 'სკვერი II მიკრორაიონში, კორპუსები 36 და 37 (2020news, 02.04.2026)', 'url': 'https://2020news.ge/news/sazogadoeba/tbilisis-meri-gldanis-meore-mikroraionshi-skveris-motsyobis-samushaoebs-gaetsno', 'licence': 'facts cited'},
    'ipress_md1': {'title': 'სკვერი I მიკრორაიონში, კორპუსები 19 და 19ა (ipress.ge, 13.08.2024)', 'url': 'https://ipress.ge/news/sazogadoeba/gldanis-i-mikroraionis-n19-19-a-korpusebtan-skveris-motsyoba-mimdinareobs', 'licence': 'facts cited'},
    'imtavroba_md6': {'title': 'სკვერი VI მიკრორაიონში, 22-ე კორპუსთან (imtavroba.ge, 14.05.2026)', 'url': 'https://imtavroba.ge/news/tbilisi/gldanis-me-6-mikroraionshi-avtofarekhebisa-da-ukanono-shemoghobvebis-demontazhis-shemdeg-skveri-moetsyo', 'licence': 'facts cited'},
    'commersant_md3c': {'title': 'სკვერი III მიკრორაიონში, კორპუსები 69 და 70 (Commersant, 27.04.2023)', 'url': 'https://commersant.ge/news/society/gldanis-gamgeobas-skveris-motsyoba-350-000-lari-daujdeba', 'licence': 'facts cited'},
    'commersant_md3a': {'title': 'სკვერი III მიკრორაიონში, კორპუსები 3ა და 3ბ (Commersant, 05.05.2025)', 'url': 'https://commersant.ge/news/infrastructure/gldanis-mesame-mikroraionshi-1-500-kvadratul-metramde-fartobze-skveris-reabilitatsia-mimdinareobs-tbilisis-meria', 'licence': 'facts cited'},
    'news2020_md3b': {'title': 'სკვერი III მიკრორაიონში, 3ბ კორპუსთან (2020news, 20.08.2026)', 'url': 'https://2020news.ge/news/sazogadoeba/gldanshi-iii-mikroraionis-n3b-korpusis-mimdebared-skveri-moetsyo', 'licence': 'facts cited'},
    'metronome_md3b': {'title': 'სკვერი III მიკრორაიონში, 3ბ კორპუსთან (Mix Metronome, 20.08.2026)', 'url': 'https://mix.metronome.ge/news/322572', 'licence': 'facts cited'},
    'ipn_md3n': {'title': 'სკვერი III მიკრორაიონში, მე-9 კორპუსთან (InterPressNews, 09.07.2024)', 'url': 'https://www.interpressnews.ge/ka/article/805621-gldanis-mesame-mikroraionis-n9-korpustan-skveris-mocqoba-daicqo/', 'licence': 'facts cited'},
    'gtg_park': {'title': 'გლდანის პარკი, aerial photographs (Georgian Travel Guide), looked at only', 'url': 'https://georgiantravelguide.com/ka/gldanis-parki', 'licence': 'facts cited'}}
NEW = [
    dict(id='z:play-8east', at=(159.9, 900.6), src=['commersant_md8a', 'esri']),                  # VIII, blocks 28 to 33
    dict(id='z:play-8mid', at=(51.8, 667.3), src=['esri'], sat=True),                              # VIII, the square west of it
    dict(id='z:play-4west', at=(-386.3, -395.3), src=['ipn_md4', 'esri']),                         # IV, blocks 110 to 112, the western end; OpenStreetMap has the eastern one
    dict(id='z:play-1', at=(399.4, -809), src=['primetime_md1', 'esri'], pos_c='crowns'),          # I, blocks 17, 18 and 20
    dict(id='z:play-5', at=(517.1, -67.8), src=['commersant_md5', 'esri'], pos_c='crowns'),        # V, block 10
    dict(id='z:play-7', at=(518.5, 506.3), src=['ipress_md7', 'esri'], pos_c='crowns'),            # VII, block 10
    dict(id='z:play-2', at=(-156.5, -807), src=['news2020_md2', 'commersant_md2', 'esri']),  # II, blocks 36, 37 and 46
    dict(id='z:play-1b', at=(430, -722.6), src=['ipress_md1', 'esri'], pos_c='crowns'),             # I, blocks 19 and 19ა
    dict(id='z:play-6', at=(8.8, 323.6), src=['imtavroba_md6']),                                    # VI, block 22
    dict(id='z:play-3', at=(143.5, -644), src=['commersant_md3c', 'esri']),                        # III, blocks 69 and 70
    dict(id='z:play-3a', at=(596.2, -592), src=['commersant_md3a']),                                 # III, between blocks 3ა and 3ბ
    dict(id='z:play-3b', at=(649.6, -573.6), src=['news2020_md3b', 'metronome_md3b']),              # III, the strip by block 3ბ, placed by the block behind it on a photograph
    dict(id='z:play-3nine', at=(425, -403), src=['ipn_md3n', 'esri']),                              # III, the garden by block 9
    dict(id='z:play-3oval', at=(130.2, -410.6), src=['esri'], sat=True),                           # III, by the park with the yellow track
    dict(id='z:play-5long', at=(331, 113), src=['esri'], sat=True),                                # V, the long park, among its coloured grounds
    dict(id='z:play-smalllake', at=(-423, 986.5), src=['ambebi_lake', 'esri']),                    # the park round the small lake, opened in September 2025
    dict(id='z:play-theatre', at=(-338.6, -1580), src=['mapillary']),                              # the estate behind the Akhmeteli Theatre, in its garden
    dict(id='z:play-kurdadze', at=(-324.6, -149.2), src=['mapillary'])]                            # IV, Kurdadze street, behind the low green fence
MOVED = {'n1954928607': dict(at=(-65.5, 155), src=['osm', 'gtg_park'])}  # Gldani park: OpenStreetMap has it at the exercise machines, a hundred metres west of where the photographs show it

def pip(r, x, y): return sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(r, r[1:] + r[:1])) % 2 == 1
def add():
    def load(n): return json.load(open(f'{OUT}/{n}.json', encoding='utf-8'))
    def save(n, o): open(f'{OUT}/{n}.json', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
    p, s, md = load('places'), load('sources'), load('gldani')['md']; s.update(SRC); P = [q for q in p['p'] if not q['id'].startswith('z:play-')]
    for q in P:
        if q['id'] in MOVED: m = MOVED[q['id']]; q.update(x=m['at'][0], y=m['at'][1], src=m['src'])
    for q in NEW:
        x, y = q['at']; m = next((m['ka'] for m in md if pip(m['ring'], x, y)), None); P.append(dict(cat='playground', sub='playground', **{k: q[k] for k in ('id', 'src', 'pos_c', 'sat') if k in q}, x=x, y=y, **({'md': m} if m else {})))
    p['p'] = P; save('places', p); save('sources', s); print('playgrounds', sum(q['cat'] == 'playground' for q in P), 'of them ours', len(NEW))

if __name__ == '__main__': add()
