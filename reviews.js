/* =========================================================
   Aardblij Workshops · reviews op een workshoppagina
   Een review wordt via Forminit naar ons gestuurd (zelfde Form ID als de
   formulieren, zie site.js) en verschijnt pas op de pagina als wij hem
   zelf in de HTML zetten. Zo komt er geen spam of iets ongepasts online.

   Per review (<li class="review">): naam (h3.review-naam), datum, tekst.
     data-beleving, data-begeleiding, data-prijs = 1 t/m 5 sterren
     (oudere reviews met alleen data-sterren tonen één rij "Beoordeling")
     <time datetime="JJJJ-MM-DD"> wordt "vandaag", "1 dag geleden", "2 weken geleden" …
   Dit script tekent de sterren, de datum en het gemiddelde.
   ========================================================= */
(function () {
    const sectie = document.querySelector('[data-reviews]');
    if (!sectie) return;

    const STER = 'images/iconen/ster.svg';
    const SCORES = [['beleving', 'Beleving'], ['begeleiding', 'Begeleiding'], ['prijs', 'Prijs/kwaliteit']];
    const komma = getal => String(getal).replace('.', ',');
    const geldig = n => Number.isInteger(n) && n >= 1 && n <= 5;

    /* Een rij van 5 pixelsterren, op halve sterren afgerond */
    function sterrenRij(aantal) {
        const rij = document.createElement('span');
        rij.className = 'sterren';
        rij.setAttribute('role', 'img');
        rij.setAttribute('aria-label', komma(aantal) + ' van de 5 sterren');
        const afgerond = Math.round(aantal * 2) / 2;
        const maakSter = klasse => {
            const img = document.createElement('img');
            img.src = STER;
            img.alt = '';
            img.width = 12;
            img.height = 12;
            if (klasse) img.className = klasse;
            return img;
        };
        for (let i = 1; i <= 5; i++) {
            if (i <= afgerond) rij.append(maakSter(''));
            else if (i - 0.5 === afgerond) {
                const half = document.createElement('span');
                half.className = 'halve-ster';
                half.append(maakSter('leeg'), maakSter('helft'));
                rij.append(half);
            } else rij.append(maakSter('leeg'));
        }
        return rij;
    }

    /* "vandaag", "1 dag geleden", "3 weken geleden", "2 maanden geleden" … */
    function geleden(datum) {
        const nu = new Date();
        const dagen = Math.round((Date.UTC(nu.getFullYear(), nu.getMonth(), nu.getDate()) -
            Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate())) / 86400000);
        if (dagen < 0) return null;
        if (dagen === 0) return 'vandaag';
        if (dagen < 7) return dagen === 1 ? '1 dag geleden' : dagen + ' dagen geleden';
        if (dagen < 31) { const w = Math.floor(dagen / 7); return w === 1 ? '1 week geleden' : w + ' weken geleden'; }
        if (dagen < 365) { const m = Math.floor(dagen / 30); return m === 1 ? '1 maand geleden' : m + ' maanden geleden'; }
        const j = Math.floor(dagen / 365);
        return j + ' jaar geleden';
    }

    /* ---------- Geplaatste reviews: sterren, datum en gemiddelde ---------- */
    const gemiddelden = [];
    sectie.querySelectorAll('.review').forEach(review => {
        let rijen = SCORES
            .map(([sleutel, label]) => [label, Number(review.dataset[sleutel])])
            .filter(([, n]) => geldig(n));
        if (!rijen.length && geldig(Number(review.dataset.sterren))) {
            rijen = [['Beoordeling', Number(review.dataset.sterren)]];
        }
        if (rijen.length) {
            const blok = document.createElement('div');
            blok.className = 'review-scores';
            rijen.forEach(([label, n]) => {
                const score = document.createElement('div');
                score.className = 'review-score';
                const naam = document.createElement('span');
                naam.className = 'review-score-label';
                naam.textContent = label;
                score.append(naam, sterrenRij(n));
                blok.append(score);
            });
            const datum = review.querySelector('.review-datum');
            if (datum) datum.after(blok);
            else review.prepend(blok);
            gemiddelden.push(rijen.reduce((som, [, n]) => som + n, 0) / rijen.length);
        }

        const tijd = review.querySelector('time[datetime]');
        if (tijd) {
            const [j, m, d] = tijd.getAttribute('datetime').split('-').map(Number);
            // Alleen een maand bekend (datetime="2026-06")? Dan rekenen we vanaf het midden van die maand.
            const tekst = j && m ? geleden(new Date(j, m - 1, d || 15)) : null;
            if (tekst) {
                tijd.title = tijd.textContent;
                tijd.textContent = tekst;
            }
        }
    });

    // Nieuwste review bovenaan
    const lijst = sectie.querySelector('.review-lijst');
    const datumVan = li => li.querySelector('time[datetime]')?.getAttribute('datetime') || '';
    [...lijst.children].sort((a, b) => datumVan(b).localeCompare(datumVan(a))).forEach(li => lijst.append(li));

    // Eerst alleen de 3 nieuwste reviews; de rest achter de knop "Toon alle reviews".
    // Zonder JavaScript (en voor zoekmachines) staan ze gewoon allemaal in de pagina.
    const ZICHTBAAR = 3;
    const verborgen = [...lijst.children].slice(ZICHTBAAR);
    if (verborgen.length) {
        verborgen.forEach(li => { li.hidden = true; });
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'review-meer';
        knop.textContent = 'Toon alle reviews (' + lijst.children.length + ')';
        knop.addEventListener('click', () => {
            verborgen.forEach(li => { li.hidden = false; });
            const eerste = verborgen[0];
            eerste.tabIndex = -1;
            eerste.focus({ preventScroll: true });
            knop.remove();
        });
        lijst.after(knop);
    }

    const gemiddeldeVak = sectie.querySelector('.review-gemiddelde');
    if (gemiddeldeVak && gemiddelden.length) {
        const gemiddelde = Math.round(gemiddelden.reduce((a, b) => a + b, 0) / gemiddelden.length * 10) / 10;
        const tekst = document.createElement('span');
        tekst.textContent = komma(gemiddelde.toFixed(1)) + ' van 5 · ' + gemiddelden.length +
            (gemiddelden.length === 1 ? ' beoordeling' : ' beoordelingen');
        gemiddeldeVak.append(sterrenRij(gemiddelde), tekst);
        gemiddeldeVak.hidden = false;
    }

    /* ---------- Het formulier ---------- */
    const workshop = sectie.dataset.reviews;
    const formulier = sectie.querySelector('.review-formulier');
    const naamVeld = formulier.querySelector('[name="naam"]');
    const tekstVeld = formulier.querySelector('[name="review"]');
    const vangnet = formulier.querySelector('[name="_gotcha"]');
    const knop = formulier.querySelector('button[type="submit"]');
    const fout = formulier.querySelector('.review-verzendfout');
    const bedankt = sectie.querySelector('.review-bedankt');
    const knopTekst = knop.textContent;
    let bezig = false;

    function meld(veld, tekst) {
        const melding = document.getElementById(veld.getAttribute('aria-describedby'));
        if (tekst) veld.setAttribute('aria-invalid', 'true');
        else veld.removeAttribute('aria-invalid');
        melding.textContent = tekst || '';
        melding.hidden = !tekst;
    }

    // Sterrenkiezers: bij aanwijzen en kiezen kleuren de sterren tot en met die ster
    const kiezers = [...formulier.querySelectorAll('.sterren-kiezer')].map(veld => {
        const keuzes = [...veld.querySelectorAll('input[type="radio"]')];
        const labels = keuzes.map(input => veld.querySelector('label[for="' + input.id + '"]'));
        const gekozen = () => Number(keuzes.find(input => input.checked)?.value || 0);
        const kleur = n => labels.forEach((label, i) => label.classList.toggle('aan', i < n));
        keuzes.forEach(input => input.addEventListener('change', () => { kleur(gekozen()); meld(veld, ''); }));
        labels.forEach((label, i) => label.addEventListener('mouseenter', () => kleur(i + 1)));
        veld.querySelector('.sterren-invoer').addEventListener('mouseleave', () => kleur(gekozen()));
        return { veld, keuzes, gekozen, naam: veld.dataset.naam, label: veld.querySelector('legend').textContent };
    });

    // Een melding verdwijnt zodra het veld is ingevuld
    naamVeld.addEventListener('input', () => { if (naamVeld.value.trim()) meld(naamVeld, ''); });
    tekstVeld.addEventListener('input', () => { if (tekstVeld.value.trim().length >= 5) meld(tekstVeld, ''); });

    function controleer() {
        let eerste = null;
        kiezers.forEach(k => {
            const leeg = !k.gekozen();
            meld(k.veld, leeg ? 'Kies hoeveel sterren u geeft voor ' + k.label.toLowerCase() + '.' : '');
            if (leeg && !eerste) eerste = k.keuzes[0];
        });
        const naam = naamVeld.value.trim();
        const tekst = tekstVeld.value.trim();
        meld(naamVeld, naam ? '' : 'Vul uw naam in.');
        meld(tekstVeld, tekst.length >= 5 ? '' : 'Schrijf een paar woorden over uw ervaring.');
        if (!eerste && !naam) eerste = naamVeld;
        if (!eerste && tekst.length < 5) eerste = tekstVeld;
        if (eerste) { eerste.focus(); return false; }
        return true;
    }

    function klaar() {
        formulier.hidden = true;
        bedankt.hidden = false;
        bedankt.focus();
    }

    formulier.addEventListener('submit', async e => {
        e.preventDefault();
        if (bezig) return;
        fout.hidden = true;
        if (!controleer()) return;
        if (vangnet.value) { klaar(); return; } // robot

        const fd = new FormData();
        fd.append('fi-sender-fullName', naamVeld.value.trim().replace(/[\u2018\u2019]/g, "'"));
        kiezers.forEach(k => fd.append('fi-number-' + k.naam, String(k.gekozen())));
        fd.append('fi-text-review', tekstVeld.value.trim());
        fd.append('fi-text-workshop_review', workshop);
        fd.append('fi-text-via', 'Review');

        bezig = true;
        knop.disabled = true;
        knop.textContent = 'Bezig met versturen…';
        try {
            const resultaat = await window.AARDBLIJ.verstuur(fd);
            if (resultaat.gelukt) klaar();
            else {
                if (resultaat.fout?.veld === 'sender.fullName') meld(naamVeld, resultaat.fout.tekst);
                fout.hidden = false;
            }
        } catch (err) {
            console.error('Forminit:', err);
            fout.hidden = false;
        } finally {
            bezig = false;
            knop.disabled = false;
            knop.textContent = knopTekst;
        }
    });
})();
