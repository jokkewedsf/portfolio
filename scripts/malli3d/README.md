# 3D-mallit

Sivulla on kaksi valmista 3D-mallia:

- `assets/3d/logo.glb`: logo (luuranko ja viikate) avausnäkymässä
- `assets/3d/nimi.glb`: nimi "Joakim Rydenfelt" alatunnisteessa

`js/malli3d.js` näyttää ne. Ennen mallia ja sen sijaan, jos mallia ei voi näyttää, näkyvät kuvat `assets/3d/logo.webp` ja `assets/3d/nimi.webp`.

## Mallien rakentaminen uudelleen

Mallit tehdään piirroksesta ja fontista, joita ei ole tässä repossa:

- `buliryx.png`: logon alkuperäinen piirros
- `elan-itc-std-medium.otf`: ITC Elan -fontti. Se on kaupallinen fontti, joten sitä ei julkaista sivustolla. Sivulla on vain siitä tehty valmis malli.

1. Laita molemmat tiedostot kansioon `scripts/malli3d/lahde/`. Kansio on `.gitignore`-tiedostossa.
2. Asenna kansiossa `scripts/malli3d` kirjastot: `npm install three@0.184.0 d3-contour@4 d3-array@3 internmap@2`
3. Käynnistä palvelin repon juuressa (`python3 -m http.server 8080`) ja avaa <http://localhost:8080/scripts/malli3d/leipoja.html>.
4. Paina nappia. Selain lataa `logo.glb`- ja `nimi.glb`-tiedostot. Siirrä ne kansioon `assets/3d/`.
5. Ota uudet kuvat malleista, tallenna ne nimillä `assets/3d/logo.webp` (1200 × 900) ja `assets/3d/nimi.webp` (1000 × 500) läpinäkyvällä taustalla, ja nosta `?v=`-arvo tiedostossa `js/main.js`.

## three.js

`vendor/three-0.184.0/kirjasto.min.js` sisältää vain ne three.js-osat, joita `js/malli3d.js` käyttää. Lähde ja rakennuskomento ovat tiedostossa `scripts/malli3d/kirjasto.js`.
