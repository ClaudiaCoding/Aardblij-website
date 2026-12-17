/* =========================================================
   Aardblij Workshops · reviews op een workshoppagina
   Een review wordt via Forminit naar ons gestuurd (zelfde Form ID als de
   formulieren, zie site.js) en verschijnt pas op de pagina als wij hem
   zelf in de HTML zetten. Zo komt er geen spam of iets ongepasts online.
   Sterren: zet data-sterren="1" t/m "5" op de <li class="review">.
   Dit script tekent de sterren en het gemiddelde.
   ========================================================= */
(function () {
    const sectie = document.querySelector('[data-reviews]');
    if (!sectie) return;

    const STER = 'images/iconen/ster.svg';
    const komma = getal => String(getal).replace('.', ',');

    /* Een rij van 5 pixelsterren, waarvan `aantal` gevuld */
    function sterrenRij(aantal) {
        const rij = document.createElement('span');
        rij.className = 'sterren';
        rij.setAttribute('role', 'img');
        rij.setAttribute('aria-label', komma(aantal) + ' van de 5 sterren');
        const afgerond = Math.round(aantal * 2) / 2; // op halve sterren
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

    /* ---------- Sterren bij de geplaatste reviews + gemiddelde ---------- */
    const scores = [];
    sectie.querySelectorAll('.review[data-sterren]').forEach(review => {
        const n = Number(review.dataset.sterren);
        if (!Number.isInteger(n) || n < 1 || n > 5) return;
        scores.push(n);
        review.querySelector('figure').prepend(sterrenRij(n));
    });

    const gemiddeldeVak = sectie.querySelector('.review-gemiddelde');
    if (gemiddeldeVak && scores.length) {
        const gemiddelde = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10;
        const tekst = document.createElement('span');
        tekst.textContent = komma(gemiddelde.toFixed(1)) + ' van 5 · ' + scores.length +
            (scores.length === 1 ? ' beoordeling' : ' beoordelingen');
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

    // Sterrenkiezer: bij aanwijzen en kiezen kleuren de sterren tot en met die ster
    const kiezer = formulier.querySelector('.sterren-kiezer');
    const keuzes = [...kiezer.querySelectorAll('input[name="sterren"]')];
    const labels = keuzes.map(input => kiezer.querySelector('label[for="' + input.id + '"]'));
    const sterFout = document.getElementById(kiezer.getAttribute('aria-describedby'));

    const gekozen = () => Number(keuzes.find(input => input.checked)?.value || 0);
    const kleur = n => labels.forEach((label, i) => label.classList.toggle('aan', i < n));

    keuzes.forEach(input => input.addEventListener('change', () => {
        kleur(gekozen());
        sterFout.hidden = true;
        kiezer.removeAttribute('aria-invalid');
    }));
    labels.forEach((label, i) => label.addEventListener('mouseenter', () => kleur(i + 1)));
    kiezer.querySelector('.sterren-invoer').addEventListener('mouseleave', () => kleur(gekozen()));

    function meld(veld, tekst) {
        const melding = document.getElementById(veld.getAttribute('aria-describedby'));
        if (tekst) veld.setAttribute('aria-invalid', 'true');
        else veld.removeAttribute('aria-invalid');
        melding.textContent = tekst || '';
        melding.hidden = !tekst;
    }

    // Een melding verdwijnt zodra het veld is ingevuld
    naamVeld.addEventListener('input', () => { if (naamVeld.value.trim()) meld(naamVeld, ''); });
    tekstVeld.addEventListener('input', () => { if (tekstVeld.value.trim().length >= 5) meld(tekstVeld, ''); });

    function controleer() {
        const sterren = gekozen();
        const naam = naamVeld.value.trim();
        const tekst = tekstVeld.value.trim();
        meld(kiezer, sterren ? '' : 'Kies hoeveel sterren u de workshop geeft.');
        meld(naamVeld, naam ? '' : 'Vul uw naam in.');
        meld(tekstVeld, tekst.length >= 5 ? '' : 'Schrijf een paar woorden over uw ervaring.');
        if (!sterren) { keuzes[0].focus(); return false; }
        if (!naam) { naamVeld.focus(); return false; }
        if (tekst.length < 5) { tekstVeld.focus(); return false; }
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
        fd.append('fi-number-sterren', String(gekozen()));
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
