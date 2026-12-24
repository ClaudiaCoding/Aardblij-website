#!/usr/bin/env python3
"""Zet de geplaatste reviews klaar voor zoekmachines en AI.

Draai dit script (vanuit de hoofdmap: python3 tools/reviews.py) elke keer
nadat u een review op een workshoppagina hebt gezet of veranderd. Het:

1. leest de reviews uit het blok Reviews van elke workshoppagina;
2. zet ze, met het gemiddelde, in de verborgen code (JSON-LD, het blok
   "Service" in de <head>), zodat zoekmachines en AI ze zeker kunnen lezen;
3. vernieuwt het stuk "Wat klanten zeggen" in llms.txt.

Het script verandert alleen die twee plekken; de zichtbare reviews blijven zoals ze zijn.
"""
import html
import json
import re
from pathlib import Path

MAP = Path(__file__).resolve().parent.parent
MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli',
           'augustus', 'september', 'oktober', 'november', 'december']
SCORES = ['beleving', 'begeleiding', 'prijs']


def komma(getal):
    return f'{getal:.1f}'.replace('.', ',')


def lees_reviews(pagina):
    """Geeft (workshopnaam, [reviews]) terug, of None als de pagina geen reviewblok heeft."""
    tekst = re.sub(r'<!--.*?-->', '', pagina, flags=re.S)  # commentaar (het voorbeeld) overslaan
    sectie = re.search(r'<section class="reviews"[^>]*data-reviews="([^"]+)".*?</section>', tekst, re.S)
    if not sectie:
        return None
    reviews = []
    for li in re.finditer(r'<li class="review"([^>]*)>(.*?)</li>', sectie.group(0), re.S):
        attrs, inhoud = li.groups()
        scores = {s: int(m.group(1)) for s in SCORES
                  if (m := re.search(rf'data-{s}="(\d)"', attrs))}
        naam = re.search(r'<h3 class="review-naam">(.*?)</h3>', inhoud, re.S)
        datum = re.search(r'<time datetime="([^"]+)"', inhoud)
        alineas = re.findall(r'<p>(.*?)</p>', re.search(r'<blockquote>(.*?)</blockquote>', inhoud, re.S).group(1), re.S)
        reviews.append({
            'naam': html.unescape(naam.group(1).strip()),
            'datum': datum.group(1) if datum else '',
            'scores': scores,
            'tekst': ' '.join(html.unescape(re.sub(r'<[^>]+>', '', a)).strip() for a in alineas),
        })
    reviews.sort(key=lambda r: r['datum'], reverse=True)
    return html.unescape(sectie.group(1)), reviews


def gemiddelde(review):
    s = review['scores']
    return sum(s.values()) / len(s) if s else None


def werk_jsonld_bij(pagina, reviews):
    blok = re.search(r'(<script type="application/ld\+json">\n)(\{.*?\})(\n    </script>)', pagina, re.S)
    data = json.loads(blok.group(2))
    assert data.get('@type') == 'Service', 'eerste JSON-LD-blok is geen Service'
    data.pop('aggregateRating', None)
    data.pop('review', None)
    met_sterren = [r for r in reviews if gemiddelde(r) is not None]
    if met_sterren:
        gem = round(sum(gemiddelde(r) for r in met_sterren) / len(met_sterren), 1)
        data['aggregateRating'] = {
            '@type': 'AggregateRating',
            'ratingValue': gem,
            'bestRating': 5,
            'worstRating': 1,
            'ratingCount': len(met_sterren),
            'reviewCount': len(reviews),
        }
    if reviews:
        data['review'] = []
        for r in reviews:
            item = {
                '@type': 'Review',
                'author': {'@type': 'Person', 'name': r['naam']},
                'datePublished': r['datum'],
                'reviewBody': r['tekst'],
            }
            if gemiddelde(r) is not None:
                item['reviewRating'] = {
                    '@type': 'Rating',
                    'ratingValue': round(gemiddelde(r), 1),
                    'bestRating': 5,
                    'worstRating': 1,
                    'ratingExplanation': ', '.join(
                        f'{label}: {r["scores"][s]} van 5'
                        for s, label in zip(SCORES, ['beleving', 'begeleiding', 'prijs/kwaliteit'])
                        if s in r['scores']),
                }
            data['review'].append(item)
    nieuw = json.dumps(data, ensure_ascii=False, indent=2)
    return pagina[:blok.start(2)] + nieuw + pagina[blok.end(2):]


def maand(datum):
    delen = datum.split('-')
    return f'{MAANDEN[int(delen[1]) - 1]} {delen[0]}' if len(delen) >= 2 else datum


def llms_stuk(overzicht):
    regels = ['## Wat klanten zeggen', '',
              'Reviews van deelnemers, zoals ze op de workshoppagina\'s staan. '
              'Elke review geeft 1 tot 5 sterren voor beleving, begeleiding en prijs/kwaliteit.', '']
    for workshop, url, reviews in overzicht:
        met_sterren = [r for r in reviews if gemiddelde(r) is not None]
        kop = f'### [{workshop}]({url})'
        if met_sterren:
            gem = sum(gemiddelde(r) for r in met_sterren) / len(met_sterren)
            kop += f': gemiddeld {komma(round(gem, 1))} van 5 ({len(reviews)} ' + \
                   ('review)' if len(reviews) == 1 else 'reviews)')
        regels += [kop, '']
        for r in reviews:
            regels.append(f'- "{r["tekst"]}" ({r["naam"]}, {maand(r["datum"])})')
        regels.append('')
    return '\n'.join(regels).rstrip() + '\n'


def main():
    overzicht = []
    for bestand in sorted(MAP.glob('*.html')):
        pagina = bestand.read_text(encoding='utf-8')
        gelezen = lees_reviews(pagina)
        if not gelezen:
            continue
        workshop, reviews = gelezen
        nieuw = werk_jsonld_bij(pagina, reviews)
        if nieuw != pagina:
            bestand.write_text(nieuw, encoding='utf-8')
        if reviews:
            overzicht.append((workshop, f'https://aardblijworkshops.nl/{bestand.stem}', reviews))
        print(f'{bestand.name}: {len(reviews)} review(s)')

    llms = MAP / 'llms.txt'
    tekst = llms.read_text(encoding='utf-8')
    start, eind = '<!-- reviews:start -->', '<!-- reviews:end -->'
    stuk = f'{start}\n{llms_stuk(overzicht)}{eind}'
    if start in tekst:
        tekst = re.sub(re.escape(start) + '.*?' + re.escape(eind), lambda _: stuk, tekst, flags=re.S)
    else:  # eerste keer: vóór "## Meer informatie" zetten
        tekst = tekst.replace('## Meer informatie', stuk + '\n\n## Meer informatie', 1)
    llms.write_text(tekst, encoding='utf-8')
    print('llms.txt bijgewerkt')


if __name__ == '__main__':
    main()
