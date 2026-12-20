# Aardblij Workshops · media maken

Social media posts, stories en deelafbeeldingen in de huisstijl. Het beeld wordt
in HTML opgemaakt en met `render.js` omgezet naar PNG of JPG.

## Wat staat waar

| Bestand | Waarvoor |
|---|---|
| `huisstijl.html` | De huisstijl: kleuren, toon, woorden, beeldregels. Altijd leidend. |
| `tools/media/basis.css` | Kleuren, letter (Nunito) en bouwstenen voor media: titel, intro, lijst, tegels, kader, knop, voet. |
| `tools/media/render.js` | Zet elk `.canvas` in een HTML-bestand om naar een beeldbestand op de juiste maat. |
| `tools/media/voorbeeld/slides.html` | Voorbeeld met een omslag, een lijstslide en een story met foto. |
| `tools/media/fonts/` | Nunito (SIL Open Font License), de ronde letter van de carrousels. |
| `images/aardbei.png` | De pixelaardbei, zonder achtergrond. |
| `images/iconen/*.svg` | Pixel-iconen 12 × 12. Nieuw icoon: `tools/pixel-iconen.txt` en `python3 tools/pixelicoon.py`. |
| `images/*.jpg` | Echte workshopfoto's. |
| `instagram/` | Gemaakte posts, één map per post of carrousel. |
| `instagram/kerst-reel/` | Voorbeeld van een reel: tekstlagen (`lagen.html`) en montage met ffmpeg (`maak-reel.sh`). |

## Werkwijze

1. Maak een map `instagram/naam-van-de-post/` met een `slides.html` (kopie van het voorbeeld).
2. Eén `<section class="canvas staand">` per slide. Maten: `vierkant` 1080 × 1080,
   `staand` 1080 × 1350, `story` 1080 × 1920, `deel` 1200 × 630.
3. Renderen vanuit de hoofdmap van de site:

   ```bash
   node tools/media/render.js instagram/naam-van-de-post/slides.html
   ```

   Met een foto erin: voeg `--jpg` toe, dan blijft het bestand klein.
   Een canvas met de klasse `transparant` wordt een PNG zonder achtergrond, om over video te leggen.

## Reels

Reels zijn 1080 × 1920, 30 fps. Houd tekst tussen ongeveer 300 px en 1500 px van boven:
daarboven en daaronder legt Instagram knoppen en tekst over de video. Haal geluid en metadata
eraf (`-an -map_metadata -1`). De video zelf staat niet in de repo (groot, en met mensen erop);
bewaar de bronvideo's en de reel buiten de site.

## Regels voor media

- Spreek de lezer aan met **u**, warm en gastvrij. Naam altijd **Aardblij**, met alleen de A als hoofdletter.
- Titels in kleine letters, bosgroen, Nunito 900 (zoals de carrousel *even voorstellen*).
- Kleuren alleen uit de huisstijl: bosgroen `#2d5016`, wit, lichtgroen vlak `#f3f6ee`,
  room `#f4ecdc`, roze kader `#fff4f2` met rand `#f3c9c3`.
- Iconen zijn pixelart uit `images/iconen/`, nooit emoji's.
- Hapje en drankje alleen noemen als de klant naar ons toe komt; prijzen altijd incl. btw.
- Geen feiten verzinnen over een workshop: eerst navragen.
- Eigen foto's, of foto's waarvan zeker is dat ze gebruikt mogen worden. Haal metadata eraf
  (GPS, tijdstip, toestel) voordat een foto online gaat.
- Slot van een carrousel: het adres `aardblijworkshops.nl` op een groene knop en de aardbei.
