// Kolmiulotteiset mallit (logo avauksessa, nimi alatunnisteessa).
//
// Sivulla malli on <figure class="malli" data-malli="...glb">, jonka sisällä on valmis kuva
// samasta mallista. Kuva näkyy aina ensin. Kun sivu on latautunut ja malli tulee lähelle
// näkymää, tämä tiedosto lataa three.js-kirjaston ja vaihtaa kuvan tilalle mallin, jota voi
// kääntää vetämällä. Jos kävijä on vähentänyt animaatioita, säästää dataa tai selain ei tue
// WebGL:ää, kuva jää paikalleen eikä kirjastoa ladata lainkaan.
//
// main.js kutsuu window.alustaMallit() aina, kun se rakentaa sivun uudelleen (kielen vaihto).

const KIRJASTO = new URL("../vendor/three-0.184.0/kirjasto.min.js", import.meta.url).href;
const liikeVahennetty = window.matchMedia("(prefers-reduced-motion: reduce)");

let kirjasto = null;
const gltfMuisti = new Map();
const kaynnissa = new Set();
let sivuValmis = false;

function voiNayttaa() {
  if (liikeVahennetty.matches) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  try {
    const kangas = document.createElement("canvas");
    return !!(kangas.getContext("webgl2") || kangas.getContext("webgl"));
  } catch (virhe) {
    return false;
  }
}

function lataaKirjasto() {
  if (!kirjasto) kirjasto = import(KIRJASTO);
  return kirjasto;
}

function lataaMalli(T, osoite) {
  if (!gltfMuisti.has(osoite)) gltfMuisti.set(osoite, new T.GLTFLoader().loadAsync(osoite));
  return gltfMuisti.get(osoite);
}

class Nayttamo {
  constructor(T, kuva, gltf) {
    this.kuva = kuva;
    this.keinu = Number(kuva.getAttribute("data-keinu") || "0.5");

    const renderoija = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderoija.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderoija.shadowMap.enabled = true;
    renderoija.shadowMap.type = T.PCFShadowMap;
    renderoija.domElement.className = "malli-kangas";
    renderoija.domElement.setAttribute("aria-hidden", "true");
    this.renderoija = renderoija;

    const nayttamo = new T.Scene();
    this.nayttamo = nayttamo;
    // Sama valaistus kuin alkuperäisessä 3D-näkymässä: taivas, avainvalo varjolla ja täyttövalo takaa.
    nayttamo.add(new T.HemisphereLight(0xffffff, 0xd8d2c4, 1.0));
    const avain = new T.DirectionalLight(0xffffff, 2.2);
    avain.position.set(4, 7, 5);
    avain.castShadow = true;
    avain.shadow.mapSize.set(1024, 1024);
    avain.shadow.bias = -0.0002;
    nayttamo.add(avain);
    const tayte = new T.DirectionalLight(0xfff4e6, 0.5);
    tayte.position.set(-5, 3, -4);
    nayttamo.add(tayte);

    const malli = gltf.scene.clone();
    malli.traverse(function (osa) {
      if (osa.isMesh) osa.castShadow = osa.receiveShadow = true;
    });
    this.malli = malli;
    nayttamo.add(malli);

    const laatikko = new T.Box3().setFromObject(malli);
    const pallo = laatikko.getBoundingSphere(new T.Sphere());
    const lattia = new T.Mesh(new T.PlaneGeometry(50, 50), new T.ShadowMaterial({ opacity: 0.22 }));
    lattia.rotation.x = -Math.PI / 2;
    lattia.position.y = laatikko.min.y;
    lattia.receiveShadow = true;
    nayttamo.add(lattia);
    const varjoAla = pallo.radius * 3;
    Object.assign(avain.shadow.camera, { left: -varjoAla, right: varjoAla, top: varjoAla, bottom: -varjoAla });
    avain.shadow.camera.updateProjectionMatrix();

    // Kamera edestä, hieman yläviistosta. Etäisyys lasketaan mallin leveydestä ja korkeudesta
    // (sovita), jotta leveä ja litteä malli täyttää ruudun.
    this.kamera = new T.PerspectiveCamera(30, 1, 0.01, 100);
    const kamera = this.kamera;
    this.keskipiste = pallo.center.clone();
    this.puoliLeveys = (laatikko.max.x - laatikko.min.x) / 2;
    this.puoliKorkeus = (laatikko.max.y - laatikko.min.y) / 2;
    this.suunta = new T.Vector3(0, 0.22, 1).normalize();
    this.vara = Number(kuva.getAttribute("data-vara") || "1.12");
    kamera.position.copy(this.keskipiste).add(this.suunta); // aloituskulma, etäisyys asetetaan sovita()-kutsussa

    const ohjain = new T.OrbitControls(kamera, renderoija.domElement);
    ohjain.target.copy(pallo.center);
    ohjain.enableZoom = false; // rulla vierittää sivua, ei zoomaa mallia
    ohjain.enablePan = false;
    ohjain.enableDamping = true;
    ohjain.dampingFactor = 0.08;
    ohjain.minPolarAngle = Math.PI * 0.3;
    ohjain.maxPolarAngle = Math.PI * 0.56;
    ohjain.update();
    // Pystysuuntainen pyyhkäisy vierittää sivua puhelimella. Vaakasuuntainen kääntää mallia.
    renderoija.domElement.style.touchAction = "pan-y";
    this.ohjain = ohjain;

    // Malli keinuu hitaasti puolelta toiselle. Kun kävijä tarttuu siihen, keinunta pysähtyy
    // ja jatkuu hetken kuluttua siitä kulmasta, johon se jäi.
    this.aika = 0;
    this.keinuu = true;
    this.paluu = 0;
    ohjain.addEventListener("start", () => {
      this.keinuu = false;
      window.clearTimeout(this.paluu);
      kuva.classList.add("on-kaannetty");
    });
    ohjain.addEventListener("end", () => {
      window.clearTimeout(this.paluu);
      this.paluu = window.setTimeout(() => { this.keinuu = true; }, 4000);
    });

    kuva.appendChild(renderoija.domElement);
    this.sovita();
    ohjain.update();
    this.koko = new ResizeObserver(() => this.sovita());
    this.koko.observe(kuva);

    this.nakyvissa = false;
    this.edellinen = 0;
    this.kierros = (aikaleima) => {
      const dt = this.edellinen ? Math.min(0.05, (aikaleima - this.edellinen) / 1000) : 0;
      this.edellinen = aikaleima;
      if (this.keinuu) this.aika += dt;
      this.malli.rotation.y = this.keinu * Math.sin(this.aika * 0.45);
      this.ohjain.update();
      this.renderoija.render(this.nayttamo, this.kamera);
      if (!this.valmis) {
        this.valmis = true;
        kuva.classList.add("on-valmis");
      }
    };
    this.tarkkailija = new IntersectionObserver((merkinnat) => {
      this.nakyvissa = merkinnat[merkinnat.length - 1].isIntersecting;
      this.paivitaKierros();
    });
    this.tarkkailija.observe(kuva);
    this.nakyvyys = () => this.paivitaKierros();
    document.addEventListener("visibilitychange", this.nakyvyys);
  }

  sovita() {
    const leveys = this.kuva.clientWidth || 1;
    const korkeus = this.kuva.clientHeight || 1;
    this.renderoija.setSize(leveys, korkeus, false);
    const kamera = this.kamera;
    kamera.aspect = leveys / korkeus;
    // Keinuessa malli kääntyy sivuttain, joten leveydelle jätetään vähän lisää tilaa.
    const tan = Math.tan((kamera.fov * Math.PI) / 360);
    const etaisyys = Math.max(this.puoliKorkeus / tan, this.puoliLeveys / (tan * kamera.aspect)) * this.vara;
    const kohde = this.ohjain.target;
    const suunta = kamera.position.clone().sub(kohde).normalize();
    kamera.position.copy(kohde).add(suunta.multiplyScalar(etaisyys));
    kamera.near = etaisyys / 100;
    kamera.far = etaisyys * 10;
    kamera.updateProjectionMatrix();
  }

  // Piirretään vain, kun malli on näkyvissä ja välilehti on auki.
  paivitaKierros() {
    const pyorii = this.nakyvissa && !document.hidden;
    this.edellinen = 0;
    this.renderoija.setAnimationLoop(pyorii ? this.kierros : null);
  }

  hylkaa() {
    this.renderoija.setAnimationLoop(null);
    window.clearTimeout(this.paluu);
    this.tarkkailija.disconnect();
    this.koko.disconnect();
    document.removeEventListener("visibilitychange", this.nakyvyys);
    this.ohjain.dispose();
    this.renderoija.dispose();
    this.renderoija.forceContextLoss();
    this.renderoija.domElement.remove();
  }
}

function kaynnista(kuva) {
  if (kuva.getAttribute("data-malli-tila")) return;
  kuva.setAttribute("data-malli-tila", "odottaa");
  // Ladataan vasta, kun malli on lähellä näkymää: alatunnisteen malli ei hidasta avausta.
  const lahella = new IntersectionObserver(function (merkinnat) {
    if (!merkinnat.some(function (m) { return m.isIntersecting; })) return;
    lahella.disconnect();
    kuva.setAttribute("data-malli-tila", "latautuu");
    lataaKirjasto()
      .then(function (T) {
        return lataaMalli(T, kuva.getAttribute("data-malli")).then(function (gltf) {
          if (!kuva.isConnected) return;
          kaynnissa.add(new Nayttamo(T, kuva, gltf));
          kuva.setAttribute("data-malli-tila", "kaynnissa");
        });
      })
      .catch(function (virhe) {
        // Kuva jää näkyviin. Virhe kirjataan, jotta sen voi selvittää.
        kuva.setAttribute("data-malli-tila", "virhe");
        console.warn("3D-mallia ei voitu näyttää:", virhe);
      });
  }, { rootMargin: "300px 0px" });
  lahella.observe(kuva);
}

function alustaMallit() {
  // Kielen vaihto rakentaa sivun uudelleen: vanhat näyttämöt pois, uudet tilalle.
  kaynnissa.forEach(function (n) {
    if (!n.kuva.isConnected) {
      n.hylkaa();
      kaynnissa.delete(n);
    }
  });
  if (!sivuValmis || !voiNayttaa()) return;
  document.querySelectorAll("figure.malli[data-malli]").forEach(kaynnista);
}

window.alustaMallit = alustaMallit;

// Aloitetaan vasta, kun sivu on muuten valmis, jotta kirjasto ei kilpaile tekstin ja kuvien kanssa.
function aloita() {
  sivuValmis = true;
  alustaMallit();
}
function kunSivuValmis() {
  const odota = window.requestIdleCallback || function (f) { return window.setTimeout(f, 300); };
  odota(aloita, { timeout: 2500 });
}
if (document.readyState === "complete") kunSivuValmis();
else window.addEventListener("load", kunSivuValmis, { once: true });

liikeVahennetty.addEventListener("change", function () {
  if (!liikeVahennetty.matches) return;
  kaynnissa.forEach(function (n) {
    n.kuva.classList.remove("on-valmis");
    n.hylkaa();
  });
  kaynnissa.clear();
});
