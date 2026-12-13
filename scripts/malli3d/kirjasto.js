// Lähde tiedostolle vendor/three-0.184.0/kirjasto.min.js: vain ne three.js-osat, joita js/malli3d.js käyttää.
// Rakennus (three@0.184.0 ja esbuild asennettuina):
//   npx esbuild scripts/malli3d/kirjasto.js --bundle --minify --format=esm --legal-comments=none \
//     --banner:js="/* three.js r184, MIT License, see LICENSE */" --outfile=vendor/three-0.184.0/kirjasto.min.js
export { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Mesh, PlaneGeometry, ShadowMaterial, Box3, Sphere, Vector3, PCFShadowMap } from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
