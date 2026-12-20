#!/usr/bin/env node
/*
  Aardblij Workshops · HTML naar PNG

  Maakt van elk .canvas-blok in een HTML-bestand een PNG, op de exacte maat
  van dat blok (zie basis.css: .vierkant, .staand, .story, .deel).

  Gebruik (vanuit de hoofdmap van de site):
      node tools/media/render.js instagram/naam/slides.html
      node tools/media/render.js instagram/naam/slides.html --jpg     (JPG, kleiner, voor foto's)

  De bestanden komen naast het HTML-bestand: 1.png, 2.png, ...
  Een canvas met id="omslag" wordt omslag.png.
  Een canvas met de klasse "transparant" wordt een PNG zonder achtergrond:
  een tekstlaag om over video te leggen (zie instagram/kerst-reel).
*/
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const bron = process.argv[2];
  const jpg = process.argv.includes('--jpg');
  if (!bron || !fs.existsSync(bron)) {
    console.error('Gebruik: node tools/media/render.js pad/naar/bestand.html [--jpg]');
    process.exit(1);
  }
  const map = path.dirname(path.resolve(bron));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.resolve(bron));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');

  const blokken = await page.$$('.canvas');
  if (!blokken.length) console.error('Geen .canvas gevonden.');
  let nr = 0;
  for (const blok of blokken) {
    nr++;
    const id = await blok.getAttribute('id');
    const doorzichtig = await blok.evaluate(el => el.classList.contains('transparant'));
    const alsJpg = jpg && !doorzichtig;
    const naam = (id || String(nr)) + (alsJpg ? '.jpg' : '.png');
    const uit = path.join(map, naam);
    if (doorzichtig) await page.addStyleTag({ content: 'html, body { background: transparent !important; }' });
    if (alsJpg) await blok.screenshot({ path: uit, type: 'jpeg', quality: 88 });
    else await blok.screenshot({ path: uit, omitBackground: doorzichtig });
    const kb = Math.round(fs.statSync(uit).size / 1024);
    const box = await blok.boundingBox();
    console.log(`${path.relative(process.cwd(), uit)}  ${Math.round(box.width)}×${Math.round(box.height)}  ${kb} KB`);
  }
  await browser.close();
})();
