# Joakim Rydenfelt

Kaksikielinen staattinen sivusto. Julkinen osoite on <https://jokkewedsf.github.io/portfolio/>.

## Rakenne

- `index.html` on etusivu
- `ratkaisut/chatbot/` on oman chatin sivu
- `js/sisalto.js` sisältää tekstit kohdissa `kielet.fi` ja `kielet.en`
- `js/main.js` kokoaa etusivun, `js/ratkaisu.js` tuotesivun
- `js/keskustelu.js` on tekoäly-Joakimin keskustelu. Osoite on `window.JOAKIM_AI_ENDPOINT` tiedostossa `js/sisalto.js`: `https://joakim-ai.jokkewedsf.workers.dev`.
- `worker/` on Cloudflare Worker. Ohje on tiedostossa `worker/README.md`.
- `css/styles.css` on ulkoasu
- `fonts/` sisältää sivun fontit (Inter, Instrument Serif, IBM Plex Mono). Ne ladataan omalta sivustolta, ei Google Fontsista. Lisenssit ovat samassa kansiossa ja tiedostossa `THIRD-PARTY.md`.
- `js/malli3d.js` näyttää 3D-logon avausnäkymässä ja 3D-nimen alatunnisteessa. Mallit ovat kansiossa `assets/3d/`, three.js kansiossa `vendor/`. Ohje mallien rakentamiseen on tiedostossa `scripts/malli3d/README.md`.
- `assets/kentta/` sisältää Kenttä-demon videon puhelimella (`kentta-demo.mp4`, 780 × 1328, ilman ääntä) ja sen alkukuvan (`kentta-koti.webp`). Video on tallennettu tehty.io-repon GitHub Pages -versiosta. Se toistuu itsestään vain näkyvissä ollessaan, eikä lainkaan, jos kävijä on vähentänyt animaatioita.
- `assets/jakokuva.png` näkyy, kun sivun linkki jaetaan esimerkiksi LinkedInissä. Pohja on `scripts/jakokuva.html`.
- `404.html` näytetään, jos osoite ei vastaa sivua

## Paikallinen katselu

```bash
python3 -m http.server 8080
```

Avaa <http://localhost:8080> ja <http://localhost:8080/ratkaisut/chatbot/>.

`node scripts/tarkista.js` tarkistaa syntaksin ja muutaman sisältösäännön.

## Uusi ratkaisusivu

1. Lisää `{ id, polku }` listaan `katalogi` tiedostossa `js/sisalto.js`.
2. Kirjoita tekstit molempiin kieliin.
3. Kopioi `ratkaisut/chatbot/index.html` uuteen kansioon. Pidä polut suhteellisina, esimerkiksi `../../css/styles.css`.

Oman chatin kokeilu avaa saman widgetin kuin etusivu. Avain ja tietopohja eivät ole sivun koodissa.

## Julkaisu

GitHub Pages julkaisee haaran `main` juuren. Muutokset tehdään omaan haaraan ja yhdistetään `main`-haaraan pull requestilla. Tekstejä muokataan tiedostossa `js/sisalto.js`.

Sivut viittaavat paikallisiin tyyleihin ja skripteihin kyselyllä `?v=`, koska Pages pitää tiedostoja välimuistissa kymmenen minuuttia. Kun muutat `css/`- tai `js/`-tiedostoa, nosta sama `?v=`-arvo jokaiseen paikalliseen `link rel="stylesheet"`- ja `script src`-viitteeseen tiedostoissa `index.html` ja `ratkaisut/chatbot/index.html`. Muuten Safari voi jatkaa vanhalla skriptillä.
