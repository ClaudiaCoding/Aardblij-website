/* =========================================================
   Aardblij Workshops · reviews op een workshoppagina
   Een review wordt via Forminit naar ons gestuurd (zelfde Form ID als de
   formulieren, zie site.js) en verschijnt pas op de pagina als wij hem
   zelf in de HTML zetten. Zo komt er geen spam of iets ongepasts online.
   ========================================================= */
(function () {
    const sectie = document.querySelector('[data-reviews]');
    if (!sectie) return;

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
        veld.setAttribute('aria-invalid', tekst ? 'true' : 'false');
        melding.textContent = tekst || '';
        melding.hidden = !tekst;
    }

    function controleer() {
        const naam = naamVeld.value.trim();
        const tekst = tekstVeld.value.trim();
        meld(naamVeld, naam ? '' : 'Vul uw naam in.');
        meld(tekstVeld, tekst.length >= 5 ? '' : 'Schrijf een paar woorden over uw ervaring.');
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
