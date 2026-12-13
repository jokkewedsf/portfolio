const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { spawnSync } = require("child_process");

const juuri = path.resolve(__dirname, "..");
const virheet = [];

function fail(viesti) {
  virheet.push(viesti);
}

function lue(rel) {
  const tiedosto = path.join(juuri, rel);
  if (!fs.existsSync(tiedosto)) {
    fail("Puuttuu: " + rel);
    return "";
  }
  return fs.readFileSync(tiedosto, "utf8");
}

["js/sisalto.js", "js/main.js", "js/keskustelu.js", "js/tausta.js", "js/ratkaisu.js", "js/malli3d.js"].forEach(function (tiedosto) {
  const tulos = spawnSync(process.execPath, ["--check", path.join(juuri, tiedosto)], { encoding: "utf8" });
  if (tulos.status !== 0) fail(tiedosto + " ei ole kelvollista JavaScriptiä:\n" + (tulos.stderr || tulos.stdout));
});

const hiekkalaatikko = { window: {} };
vm.createContext(hiekkalaatikko);
try {
  vm.runInContext(lue("js/sisalto.js"), hiekkalaatikko, { filename: "js/sisalto.js" });
} catch (virhe) {
  fail("js/sisalto.js ei latautunut: " + virhe.message);
}

const data = hiekkalaatikko.window.SIVUN_SISALTO;
if (!data) {
  fail("SIVUN_SISALTO puuttuu");
} else {
  if (data.etunimi !== "Joakim" || data.sukunimi !== "Rydenfelt") {
    fail("Nimen on pysyttävä vahvistettuna, kunnes sitä muokataan tietoisesti: Joakim Rydenfelt");
  }
  const kielet = data.kielet || {};
  ["fi", "en"].forEach(function (koodi) {
    const sivu = kielet[koodi];
    if (!sivu) {
      fail("Kieli puuttuu: " + koodi);
      return;
    }
    const github = sivu.yhteys && sivu.yhteys.github && sivu.yhteys.github.osoite;
    const linkedin = sivu.yhteys && sivu.yhteys.linkedin && sivu.yhteys.linkedin.osoite;
    if (github !== "https://github.com/jokkewedsf/portfolio") fail(koodi + ": GitHub-osoite puuttuu");
    if (linkedin !== "https://www.linkedin.com/in/joakim-rydenfelt") fail(koodi + ": LinkedIn-osoite puuttuu");
    if (sivu.yhteys.sahkoposti !== "joakimrydenfelt@gmail.com") fail(koodi + ": vahvistettu sähköposti puuttuu");
    if (!sivu.osaaminen || !Array.isArray(sivu.osaaminen.kohdat) || sivu.osaaminen.kohdat.length < 4) {
      fail(koodi + ": osaamiskokonaisuuksia pitää olla vähintään neljä");
    }
    const osaaminenTeksti = JSON.stringify(sivu.osaaminen.kohdat || []);
    if (!/CRM/i.test(osaaminenTeksti) || !/ERP/i.test(osaaminenTeksti)) {
      fail(koodi + ": osaamisesta pitää kertoa CRM- ja ERP-työskentely");
    }
    if (!Array.isArray(sivu.tyot.projektit) || !sivu.tyot.projektit.length) fail(koodi + ": työt puuttuvat");
    sivu.tyot.projektit.forEach(function (projekti, indeksi) {
      if (projekti.onEsimerkki !== false) fail(koodi + " työkortti " + indeksi + " on esimerkki");
      if (!projekti.nimi || !projekti.organisaatio || !projekti.rooli) fail(koodi + " työkortilta puuttuu nimi");
      if (projekti.linkki) fail(koodi + " työkortissa on vahvistamaton linkki");
    });
    const osiot = ["johtaminen", "myynti", "teknologia", "sertifikaatit", "kokemus", "suosittelut", "yhteys"];
    if (!sivu.valitut || !Array.isArray(sivu.valitut.kohdat) || sivu.valitut.kohdat.length !== 3) {
      fail(koodi + ": valittuja töitä pitää olla kolme");
    }
    if ((sivu.navigointi || []).map(function (kohta) { return kohta.id; }).join("|") !== osiot.join("|")) {
      fail(koodi + ": sivun navigoinnin järjestys ei vastaa lukujärjestystä");
    }
    if (!sivu.ratkaisut || !sivu.chatbot || !sivu.omaChat) fail(koodi + ": ratkaisu tai oma chat puuttuu");
    if (/€|\$|alk\.\s*\d/.test(JSON.stringify(sivu.chatbot || {}))) {
      fail(koodi + ": tuotesivun markkinointi sisältää hinnan");
    }
    (sivu.navigointi || []).forEach(function (kohta) {
      if (!osiot.includes(kohta.id)) fail(koodi + " navigointi viittaa tuntemattomaan osioon: " + kohta.id);
    });
  });
  const fiNimet = (kielet.fi.demo.vaiheet || []).map(function (v) { return v.nimi; });
  const enNimet = (kielet.en.demo.vaiheet || []).map(function (v) { return v.nimi; });
  const fiOdotus = ["Tarjous", "Työmääräys", "Toteutus", "Laskutus"];
  const enOdotus = ["Quote", "Work order", "Delivery", "Invoicing"];
  if (fiNimet.join("|") !== fiOdotus.join("|")) fail("Suomen demovaiheet ovat väärin");
  if (enNimet.join("|") !== enOdotus.join("|")) fail("Englannin demovaiheet ovat väärin");
  const tunnukset = (kielet.fi.demo.vaiheet || []).map(function (v) { return v.id; }).join("|");
  const enTunnukset = (kielet.en.demo.vaiheet || []).map(function (v) { return v.id; }).join("|");
  if (tunnukset !== enTunnukset) fail("Demon tunnukset eivät täsmää kielien välillä");
  if (kielet.fi.demo.otsikko !== "Sama tieto tarjouksesta laskuun.") fail("Demon otsikko puuttuu");
  if (kielet.fi.demo.johdanto !== "Samaa tietoa ei tarvitse kirjoittaa joka vaiheessa uudelleen.") {
    fail("Demon johdanto puuttuu");
  }
  if (kielet.fi.demo.huom !== "Keksitty esimerkki. Tämä ei ole käytössä oleva ERP eikä asiakkaalle toimitettu projekti.") {
    fail("Demon huomautus puuttuu");
  }
  const kenttaFi = kielet.fi.kentta || {};
  const kenttaEn = kielet.en.kentta || {};
  if (kenttaFi.demoTeksti !== "Avaa Kenttä-demo") fail("Kenttä-demon suomenkielinen kutsu puuttuu");
  if (kenttaFi.lahdeTeksti !== "Lähdekoodi GitHubissa") fail("Kenttä-lähdekoodin suomenkielinen linkki puuttuu");
  if (kenttaFi.demo !== "https://jokkewedsf.github.io/tehty.io/" || kenttaEn.demo !== kenttaFi.demo) {
    fail("Kenttä-demon osoite puuttuu");
  }
  if (kenttaFi.lahde !== "https://github.com/jokkewedsf/tehty.io" || kenttaEn.lahde !== kenttaFi.lahde) {
    fail("Kenttä-lähdekoodin osoite puuttuu");
  }
  if (!kenttaFi.teksti || !/selaimessasi/.test(kenttaFi.teksti) || !/Nordic Service Oy/.test(kenttaFi.teksti)) {
    fail("Kenttä-esittely ei kerro selaindemosta");
  }
  if (!kenttaEn.teksti || !/only in your browser/.test(kenttaEn.teksti)) fail("Kentän englanninkielinen esittely puuttuu");
  if (kielet.fi.hero.otsikko !== "Vedän Webman Oy:n myyntitiimiä, en pelkästään omaa myyntiä.") fail("Avauksen otsikko puuttuu");
  ["fi", "en"].forEach(function (koodi) {
    const lista = kielet[koodi] && kielet[koodi].sertifikaatit && kielet[koodi].sertifikaatit.kohdat;
    if (!lista || lista.length !== 1 || lista[0].tila !== "valmis") fail(koodi + ": SAP-listassa saa olla vain vahvistettu suoritus");
    if (!lista || lista[0].nimi !== "Exploring End-to-End Business Processes in SAP") fail(koodi + ": SAP-kurssin nimi puuttuu");
    const tarkistus = lista && lista[0].tarkistus && lista[0].tarkistus.osoite;
    if (tarkistus !== "https://badger.learning.sap.com/verify/xusik-nakek-cygup-fupep-futem") fail(koodi + ": SAP-tarkistusosoite puuttuu");
    const kesken = (lista || []).filter(function (kohta) { return kohta.tila === "kesken"; });
    if (kesken.length) fail(koodi + ": kesken olevaa kurssia ei ole vahvistettu nimellä");
  });
  if (!kielet.fi.sertifikaatit || !/käynnissä/.test(kielet.fi.sertifikaatit.kesken || "")) {
    fail("SAP-opintojen kesken-rivi puuttuu");
  }
  const suositukset = data.suositukset || [];
  if (suositukset.length !== 5) fail("Suosituksia pitää olla viisi");
  const suositusTeksti = JSON.stringify(suositukset);
  if (/0407769900|moontalk\.com|@/.test(suositusTeksti)) fail("Suosituksissa on yhteystieto");
  const odotetutNimet = ["Aabel Koivukangas", "Emma Rautakoski", "Darryl Stafford", "Jaakko Kärnä", "Severi Suomala"];
  if (suositukset.map(function (kohta) { return kohta.nimi; }).join("|") !== odotetutNimet.join("|")) {
    fail("Suosittelijoiden nimet tai järjestys ovat väärin");
  }
  if (kielet.fi.contact.kopioitu !== "Kopioitu") fail("Kopioinnin palaute puuttuu");
  if (!Array.isArray(data.katalogi) || data.katalogi.length !== 1 || data.katalogi[0].id !== "chatbot") {
    fail("Katalogissa saa toistaiseksi olla vain chatbot");
  }
  if (data.katalogi[0].polku !== "ratkaisut/chatbot/") fail("Chatbotin polku on väärä");
  const teksti = JSON.stringify(data);
  if (/UNIFIL-rauhanturvaaja Libanonissa ja Irakissa|NATO-operaatio|NCO, NATO|peacekeeper in Lebanon and Iraq/.test(teksti)) {
    fail("Palvelusteksti sekoittaa UNIFILin ja Irakin");
  }
  ["Paikkamerkki", "Esimerkkiprojekti", "seuraajaa", "Open to work", "software engineer", "ohjelmistokehittäjä"].forEach(function (kielletty) {
    if (teksti.toLowerCase().includes(kielletty.toLowerCase())) fail("Sisältö sisältää kielletyn tekstin: " + kielletty);
  });
  if (!/opinnot käynnissä/i.test(kielet.fi && JSON.stringify(kielet.fi))) fail("Centrian opinnot eivät näy käynnissä olevina");
  if (!/studies in progress/i.test(JSON.stringify(kielet.en || {}))) fail("Englanninkielinen teksti ei kerro opintojen olevan kesken");
  if (/(^|[^a-zäöå])oulu/i.test([teksti, lue("index.html"), lue("README.md"), lue("404.html"), lue("ratkaisut/chatbot/index.html")].join("\n"))) {
    fail("Oulu-maininta on vielä lähteessä");
  }
  ["260 000", "260,000", "Oamk", "Codelotus", "Wellthyforce", "Airbnb", "Visuaalinen visionääri", "SERE", "CAC"].forEach(function (kielletty) {
    if (teksti.indexOf(kielletty) !== -1) fail("Sisältö sisältää poistetun kohdan: " + kielletty);
  });
  const valilyonti = function (arvo) { return String(arvo).replace(/\u00A0/g, " "); };
  const fiLuku = valilyonti(kielet.fi.hero.luku + " " + kielet.fi.hero.lukuSelite);
  const enLuku = valilyonti(kielet.en.hero.luku + " " + kielet.en.hero.lukuSelite);
  if (fiLuku !== "Yli 350 000 € SaaS-myyntiä vuonna 2026 (tilanne 11/2026)") fail("Suomen myyntiluku puuttuu");
  if (!/\u00A0/.test(kielet.fi.hero.luku)) fail("Suomen luvusta puuttuu sitova välilyönti");
  if (enLuku !== "Over €350,000 in SaaS sales in 2026 (as of November 2026)") fail("Englannin myyntiluku puuttuu");
  if (kielet.fi.hero.summa !== 350000 || kielet.en.hero.summa !== 350000) fail("Myyntisumma puuttuu");
  if (!/Centria-ammattikorkeakoulu/.test(JSON.stringify(kielet.fi)) || !/Centria University of Applied Sciences/.test(JSON.stringify(kielet.en))) {
    fail("Centrian nimi puuttuu");
  }
  if (/valmistunut|tutkinto on valmis|suorittanut tutkinnon|graduated|degree completed/i.test(teksti)) {
    fail("Sisältö väittää tutkinnon valmistuneen");
  }
}

const tuoteSivu = lue("ratkaisut/chatbot/index.html");
["../../css/styles.css", "../../js/sisalto.js", "../../js/keskustelu.js", "../../js/ratkaisu.js", 'href="../../"'].forEach(function (viite) {
  if (!tuoteSivu.includes(viite)) fail("Tuotesivulta puuttuu suhteellinen viite: " + viite);
});
if (/href="\//.test(tuoteSivu)) fail("Tuotesivu käyttää juuripolkuja, jotka hajoavat alikansiossa");
const tuoteOsoite = "https://jokkewedsf.github.io/portfolio/ratkaisut/chatbot/index.html";
if (new URL("../../css/styles.css", tuoteOsoite).href !== "https://jokkewedsf.github.io/portfolio/css/styles.css") {
  fail("Tuotesivun tyylit eivät ratkea Pages-alikansioon");
}
if (new URL("../../", tuoteOsoite).href !== "https://jokkewedsf.github.io/portfolio/") {
  fail("Paluu portfolioon ei ratkea Pages-alikansioon");
}
const html = lue("index.html");
const css = lue("css/styles.css");
const main = lue("js/main.js");
const tausta = lue("js/tausta.js");
const lahde = [html, css, main, tausta].join("\n");
if (lahde.includes("piirraToripolliisi") || lahde.includes("Toripolliisi")) fail("Toripolliisi on yhä mukana");
if (!html.includes('id="kieli"') || !main.includes("localStorage")) fail("Kielivalinta puuttuu");
if (!/mailto:/.test(main)) fail("Sähköpostilinkki puuttuu");
if (!/aria-live/.test(main)) fail("Tilapäivityksen aria-live puuttuu");
if (!/prefers-reduced-motion/.test(main) || !/prefers-reduced-motion/.test(css)) fail("Liikkeen vähennys puuttuu");
const erpJarjestys = ["Tarjous", "Työmääräys", "Toteutus", "Laskutus"];
let edellinen = -1;
erpJarjestys.forEach(function (nimi) {
  const kohta = html.indexOf("<li>" + nimi + "</li>");
  if (kohta < 0 || kohta < edellinen) fail("noscript-listasta puuttuu tai järjestys on väärä: " + nimi);
  edellinen = kohta;
});
if (!main.includes('class="kentta"') || !main.includes("ulkoinen(k.demo")) {
  fail("Kenttä-kutsu ei renderöidy prosessiosion viereen");
}
if (!html.includes('href="https://jokkewedsf.github.io/tehty.io/"') || !/rel="noopener/.test(html)) {
  fail("noscript-varasta puuttuu Kenttä-demo");
}
if (/<iframe\b/i.test(html + "\n" + main + "\n" + css)) fail("Sivu upottaa iframen");

const neljasataa = lue("404.html");
const robotit = lue("robots.txt");
const sivukartta = lue("sitemap.xml");
if (!html.includes('rel="canonical" href="https://jokkewedsf.github.io/portfolio/"')) {
  fail("Etusivulta puuttuu kanoninen osoite");
}
if (!tuoteSivu.includes('rel="canonical" href="https://jokkewedsf.github.io/portfolio/ratkaisut/chatbot/"')) {
  fail("Tuotesivulta puuttuu kanoninen osoite");
}
if (!neljasataa.includes("Sivua ei löydy") || !robotit.includes("Sitemap:") || !sivukartta.includes("/ratkaisut/chatbot/")) {
  fail("Julkaisutiedostot 404, robots tai sivukartta ovat puutteelliset");
}
if (!html.includes('lang="fi"')) fail('html-kielisyys puuttuu');
if (!html.includes("https://github.com/jokkewedsf")) fail("noscript-varasta puuttuu vahvistettu GitHub-osoite");
if (!html.includes("https://www.linkedin.com/in/joakim-rydenfelt")) {
  fail("noscript-varasta puuttuu vahvistettu LinkedIn-osoite");
}
if (!html.includes("js/keskustelu.js")) fail("Keskustelun skripti puuttuu etusivulta");
function vaadiVersio(lahde, nimi) {
  (lahde.match(/<(?:script|link)\b[^>]*>/gi) || []).forEach(function (tagi) {
    const osoite = (tagi.match(/\b(?:src|href)="([^"]+)"/) || [])[1];
    if (!osoite || /^(https?:)?\/\//.test(osoite)) return;
    if (/\.(?:js|css)(?:\?|$)/.test(osoite) && osoite.indexOf("?v=") === -1) {
      fail(nimi + ": paikallisesta tiedostosta puuttuu ?v=: " + osoite);
    }
  });
}
vaadiVersio(html, "index.html");
if (/fonts\.(googleapis|gstatic)\.com/.test(html + tuoteSivu + css)) fail("Fontit pitää ladata omalta sivustolta, ei Google Fontsista");
if (/unpkg\.com|cdn\.jsdelivr|esm\.sh/.test(html + main + lue("js/malli3d.js"))) fail("three.js pitää ladata omalta sivustolta, ei CDN:stä");
if (spawnSync("git", ["ls-files", "*.otf", "*.ttf"], { cwd: juuri, encoding: "utf8" }).stdout.trim()) {
  fail("Repossa on fonttitiedosto. ITC Elan on kaupallinen fontti, eikä sitä saa julkaista sivustolla.");
}
vaadiVersio(tuoteSivu, "ratkaisut/chatbot/index.html");
if (!html.includes("Keskustele tekoäly-Joakimin kanssa — vastaukset tuottaa tekoäly Joakimin omien vastausten pohjalta")) {
  fail("noscript-varasta puuttuu tekoälymerkintä");
}
if (!/window\.JOAKIM_AI_ENDPOINT\s*=\s*"https:\/\/joakim-ai\.jokkewedsf\.workers\.dev"/.test(lue("js/sisalto.js"))) {
  fail("Julkinen tekoälyosoite puuttuu");
}
const wrangler = lue("worker/wrangler.toml");
if (!wrangler.includes('MODEL = "grok-4.20-0309-non-reasoning"')) fail("Workerin malli on väärä");
if (!wrangler.includes('id = "bf9b0a0e2ea342e28c3503c447b79fc3"')) fail("KV-nimiavaruuden id puuttuu");
if (data && data.kielet) {
  ["fi", "en"].forEach(function (koodi) {
    const keskustelu = data.kielet[koodi] && data.kielet[koodi].keskustelu;
    if (!keskustelu || !keskustelu.merkinta || !keskustelu.tietosuoja || !(keskustelu.ehdotukset || []).length) {
      fail(koodi + ": keskustelun tekstit puuttuvat");
    }
  });
  if (!data.kielet.fi.keskustelu || !/Keskustele tekoäly-Joakimin kanssa/.test(data.kielet.fi.keskustelu.merkinta)) {
    fail("Suomen tekoälymerkintä puuttuu");
  }
  if (!data.kielet.en.keskustelu || !/Talk with AI Joakim/.test(data.kielet.en.keskustelu.merkinta)) {
    fail("Englannin tekoälymerkintä puuttuu");
  }
}
["worker/worker.js", "worker/wrangler.toml", "worker/README.md", "worker/rakenna-prompti.js", "worker/tietopohja.esimerkki.md"].forEach(function (tiedosto) {
  if (!fs.existsSync(path.join(juuri, tiedosto))) fail("Puuttuva tiedosto: " + tiedosto);
});
const gitignore = lue(".gitignore");
if (!gitignore.includes("worker/tietopohja.md")) fail("Tietopohja ei ole gitignorattu");
const workerLahde = lue("worker/worker.js");
if (/sk-[A-Za-z0-9]{10,}|xai-[A-Za-z0-9]{10,}/.test(workerLahde)) fail("Workerin lähde sisältää avaimen näköisen merkkijonon");
if (!/prefers-reduced-motion/.test(css)) fail("CSS ei huomioi liikkeen vähentämistä");
if (!/:focus-visible/.test(css)) fail("CSS:stä puuttuu näkyvä fokus");
if (/href\s*=\s*"#"/.test(lahde) || /href\s*=\s*'#'/.test(lahde)) {
  fail('Lähde sisältää tyhjän href="#"-linkin');
}
if (/javascript\s*:/i.test(lahde)) fail("Lähde sisältää javascript:-osoitteen");

[
  "fonts/inter-latin-400-normal.woff2",
  "fonts/inter-latin-500-normal.woff2",
  "fonts/instrument-serif-latin-400-normal.woff2",
  "fonts/instrument-serif-latin-400-italic.woff2",
  "fonts/ibm-plex-mono-latin-400-normal.woff2",
  "fonts/ibm-plex-mono-latin-500-normal.woff2",
  "fonts/OFL-inter.txt",
  "fonts/OFL-instrument-serif.txt",
  "fonts/OFL-ibm-plex-mono.txt",
  "assets/jakokuva.png",
  "assets/kuvat/joakim-muotokuva.webp",
  "assets/3d/logo.glb",
  "assets/3d/logo.webp",
  "assets/3d/nimi.glb",
  "assets/3d/nimi.webp",
  "vendor/three-0.184.0/kirjasto.min.js",
  "assets/kentta/kentta-demo.mp4",
  "assets/kentta/kentta-koti.webp",
  "vendor/three-0.184.0/LICENSE",
  "js/malli3d.js",
  "assets/kuvat/joakim-muotokuva@2x.webp",
  "assets/logo/logo.webp",
  "assets/logo/logo.png",
  "assets/logo/favicon-32.png",
  "assets/logo/apple-touch-icon.png",
  "css/styles.css",
  "js/sisalto.js",
  "js/main.js",
  "js/tausta.js",
].forEach(function (tiedosto) {
  if (!fs.existsSync(path.join(juuri, tiedosto))) fail("Puuttuva tiedosto: " + tiedosto);
});

function kanava(hex) {
  const arvo = parseInt(hex, 16) / 255;
  return arvo <= 0.04045 ? arvo / 12.92 : ((arvo + 0.055) / 1.055) ** 2.4;
}

function kontrasti(a, b) {
  const lum = function (hex) {
    const h = hex.replace("#", "");
    const r = kanava(h.slice(0, 2));
    const g = kanava(h.slice(2, 4));
    const bl = kanava(h.slice(4, 6));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const L1 = lum(a);
  const L2 = lum(b);
  const vaalea = Math.max(L1, L2);
  const tumma = Math.min(L1, L2);
  return (vaalea + 0.05) / (tumma + 0.05);
}

const muuttujat = {};
css.replace(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g, function (_, nimi, vari) {
  muuttujat[nimi] = vari.toLowerCase();
});

const parit = [
  ["teksti", "tausta", 7],
  ["himmea", "tausta", 4.5],
  ["teksti", "kortti", 7],
  ["himmea", "kortti", 4.5],
  ["tausta", "teksti", 7],
  ["aksentti", "tausta", 4.5],
];

parit.forEach(function (pari) {
  const vaalea = muuttujat[pari[0]];
  const tumma = muuttujat[pari[1]];
  if (!vaalea || !tumma) {
    fail("Välimuuttuja puuttuu: " + pari[0] + " / " + pari[1]);
    return;
  }
  const suhde = kontrasti(vaalea, tumma);
  if (suhde < pari[2]) fail(pari[0] + " / " + pari[1] + " kontrasti " + suhde.toFixed(2) + " < " + pari[2]);
});

const vanhaTuote = ["a", "u", "l", "a"].join("");
["index.html", "404.html", "README.md", "js/sisalto.js", "js/main.js", "js/ratkaisu.js", "js/keskustelu.js", "ratkaisut/chatbot/index.html", "css/styles.css", "scripts/tarkista.js"].forEach(function (tiedosto) {
  if (new RegExp(vanhaTuote, "i").test(lue(tiedosto))) fail("Vanha tuotenimi on vielä tiedostossa " + tiedosto);
});

if (virheet.length) {
  console.error(virheet.join("\n"));
  process.exit(1);
}

console.log("Tarkistus kunnossa.");
