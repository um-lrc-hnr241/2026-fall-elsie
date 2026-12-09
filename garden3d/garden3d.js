// =============================================================
//  The Garden of Eden in 3D: a bright, sunny garden with a river,
//  fruit trees, flowers and animals. Only the fruit is clickable.
// =============================================================
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ---------- The fruit (edit names and links here) ----------
// x / y = where the apple sits on the front of the big tree's crown.
const FRUIT = [ // in reading order, sweeping clockwise up and over the tree
  { label: "Introduction", href: "../essays/introduction.html", x: -3.35, y: 10.9 },
  { label: "Build 1", href: "../essays/build-1.html", x: -2.8, y: 12.8 },
  { label: "Build 3", href: "../essays/build-3.html", x: -1.2, y: 13.9 },
  { label: "Build 4", href: "../essays/build-4.html", x: 1.15, y: 14.5 },
  { label: "Build 5", href: "../essays/build-5.html", x: 2.95, y: 13.1 },
  { label: "Conclusion", href: "../essays/conclusion.html", x: 3.6, y: 11.05 },
];
const FORBIDDEN = { label: "The Forbidden Fruit", x: 0.9, y: 9.7 };
FRUIT.forEach((f) => (f.href = new URL(f.href, import.meta.url).href)); // links work from any page

// ---------- Helpers ----------
let seed = 2024;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (a) => a[Math.floor(rand() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mats = new Map();
const mat = (color, opts = {}) => {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts }));
  return mats.get(key);
};
function mesh(geo, material, { pos, rot, scale, shadow = true, parent } = {}) {
  const m = new THREE.Mesh(geo, typeof material === "string" ? mat(material) : material);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale);
  m.castShadow = shadow; m.receiveShadow = true;
  (parent || scene).add(m);
  return m;
}

// ---------- Renderer, scene, camera ----------
const holder = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
holder.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe6f2, 100, 300);
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 600);
const TARGET = V(0, 6.2, 0);
const REST = 1.42; // how far back the camera rests (bigger = more of the garden in view)
let controls = null;
let camDist = 24;
function fitCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfW = aspect < 1 ? 6.6 : 9.5;
  camDist = Math.max(24, halfW / (tanH * aspect));
  TARGET.y = aspect < 1 ? 7.8 : 7.0;
  if (controls) { controls.maxDistance = camDist * REST * 1.06; controls.minDistance = camDist * REST * 0.98; controls.target.copy(TARGET); }
}
fitCamera();

// ---------- Light ----------
const SUN_DIR = V(-0.45, 0.75, 0.5).normalize();
scene.add(new THREE.HemisphereLight(0xcfeaff, 0x5a8a2a, 1.0));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.copy(SUN_DIR).multiplyScalar(60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 150 });
sun.shadow.bias = -0.0006;
scene.add(sun);

// ---------- Sky dome with sun glow ----------
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(400, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: SUN_DIR } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 sunDir; varying vec3 vD;
      void main(){
        float h = max(vD.y, 0.0);
        vec3 col = mix(vec3(0.83,0.92,0.96), vec3(0.22,0.55,0.92), pow(h, 0.55));
        float s = max(dot(normalize(vD), sunDir), 0.0);
        col += vec3(1.0,0.95,0.8) * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.25);
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
));

// ---------- Terrain with a river ----------
const riverX = (z) => 13 + 5 * Math.sin(z * 0.07) + z * 0.05;
function height(x, z) {
  let y = 0.5 * Math.sin(x * 0.09 + 1) * Math.cos(z * 0.08) + 0.3 * Math.sin(x * 0.21) * Math.sin(z * 0.17);
  y *= Math.min(1, Math.hypot(x, z) / 12);                      // flat around the big tree
  if (z < -50) y += (-(z + 50)) * 0.07 * (0.6 + 0.4 * Math.sin(x * 0.05)); // gentle hills far away
  if (Math.abs(x) > 70) y += (Math.abs(x) - 70) * 0.08;
  const d = Math.abs(x - riverX(z));
  if (z < 60 && z > -130) y = lerp(-0.9, y, smooth(2.6, 5.2, d)); // the riverbed
  return y;
}
{
  const g = new THREE.PlaneGeometry(420, 420, 240, 240).rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = height(x, z);
    p.setY(i, y);
    const d = Math.abs(x - riverX(z));
    const n = 0.5 + 0.5 * Math.sin(x * 0.3 + Math.cos(z * 0.23) * 2) * Math.cos(z * 0.27);
    c.setHSL(0.27 + n * 0.04, 0.7, 0.3 + n * 0.08 + Math.min(0.06, Math.max(0, y) * 0.008));
    if (d < 4.6 && z > -130) c.lerp(new THREE.Color("#d8cf96"), 1 - smooth(3.4, 4.6, d)); // sandy banks
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  scene.add(ground);
}

// river surface with flowing ripples
const rippleTex = (() => {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 512;
  const x = cv.getContext("2d");
  x.fillStyle = "#3f9fe0"; x.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 70; i++) {
    const px = Math.random() * 128, py = Math.random() * 512, w = 10 + Math.random() * 30;
    x.strokeStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.5})`; x.lineWidth = 2;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + w / 2, py - 5, px + w, py); x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6);
  return t;
})();
{
  const pts = [], uv = [], idx = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const z = lerp(-150, 60, i / N), x = riverX(z), w = z < -60 ? 3.2 : 3.9;
    pts.push(x - w, -0.3, z, x + w, -0.3, z);
    uv.push(0, i / N, 1, i / N);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const river = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rippleTex, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.94 }));
  river.receiveShadow = true;
  scene.add(river);
}

// ---------- Far mountains and clouds ----------
const lumpy = (detail = 2, amt = 0.12) => {
  const g = new THREE.SphereGeometry(1, 12 * detail, 9 * detail); // smooth, softly lumpy
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + amt * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 - v.y * 2.1);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return g;
};
const blob = lumpy(2, 0.1), blobFine = lumpy(3, 0.07);
const hills = []; // the big hills on the horizon
for (let i = 0; i < 11; i++) {
  const x = -190 + i * 38 + rand() * 20, r = 30 + rand() * 26;
  hills.push(mesh(blob, pick(["#5f9e62", "#6aa86a", "#578f5c"]), { pos: [x, -2, -175 - rand() * 30], scale: [r, r * (0.55 + rand() * 0.3), r * 0.7], shadow: false }));
}
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2 + rand() * 0.2, R = 185 + rand() * 25, r = 30 + rand() * 24;
  if (Math.sin(a) < -0.7) continue; // the back is already covered
  hills.push(mesh(blob, pick(["#5f9e62", "#6aa86a", "#578f5c"]), { pos: [Math.cos(a) * R, -2, Math.sin(a) * R], scale: [r, r * (0.5 + rand() * 0.3), r], shadow: false }));
}
const clouds = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.Group();
  for (let k = 0; k < 6; k++) {
    mesh(blob, mat("#ffffff", { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.35 }),
      { parent: g, pos: [k * 3.4 - 8 + rand() * 2, rand() * 2.5 - (k % 2) * 0.8, rand() * 3], scale: 3 + rand() * 2.5, shadow: false });
  }
  g.position.set(-160 + i * 42 + rand() * 20, 34 + rand() * 14, -130 + rand() * 40);
  scene.add(g); clouds.push(g);
}

// ---------- Plants ----------
const LEAF = ["#4f9a2f", "#5fb53a", "#76c84a", "#3f8a2a", "#68b240"];
function fruitTree(x, z, s, fruitCols, crownCount = 9) {
  const y0 = height(x, z), g = new THREE.Group();
  g.position.set(x, y0, z);
  const prof = [[0.7, 0], [0.42, 0.4], [0.32, 1.5], [0.28, 3], [0.22, 3.8], [0, 3.9]].map(([a, b]) => new THREE.Vector2(a * s * 0.5, b * s));
  mesh(new THREE.LatheGeometry(prof, 12), "#7a5636", { parent: g });
  const crown = [];
  for (let i = 0; i < crownCount; i++) {
    const a = rand() * Math.PI * 2, d = rand() * 0.9;
    const p = V(Math.cos(a) * d * s * 0.8, s * (3.8 + rand() * 1.2), Math.sin(a) * d * s * 0.8);
    const r = s * (0.75 + rand() * 0.45);
    mesh(blobFine, pick(LEAF), { parent: g, pos: p.toArray(), scale: r });
    crown.push([p, r]);
  }
  if (fruitCols) {
    for (let i = 0; i < crownCount * 3; i++) {
      const [c, r] = pick(crown), dir = V(rand() - 0.5, rand() - 0.2, rand() - 0.5).normalize();
      mesh(new THREE.SphereGeometry(s * 0.09, 10, 8), mat(pick(fruitCols), { roughness: 0.4 }), { parent: g, pos: c.clone().addScaledVector(dir, r * 0.98).toArray(), shadow: false });
    }
  }
  if (fruitCols) {
    let fsd = Math.abs(Math.round(x * 131 + z * 71)) + 7;
    const rr = () => ((fsd = (fsd * 16807) % 2147483647) - 1) / 2147483646;
    const fgeo = new THREE.SphereGeometry(s * 0.12, 10, 8);
    for (let i = 0; i < 80; i++) {
      const [c, r] = crown[Math.floor(rr() * crown.length)], dir = V(rr() - 0.5, (rr() - 0.5) * 1.2, rr() - 0.25).normalize(); // all around, a little more on the front
      const p = c.clone().addScaledVector(dir, r * 0.98);
      if (crown.some(([c2, r2]) => c2 !== c && p.distanceTo(c2) < r2 * 0.95)) continue; // would be hidden
      mesh(fgeo, mat(fruitCols[Math.floor(rr() * fruitCols.length)], { roughness: 0.4 }), { parent: g, pos: p.toArray(), shadow: false });
    }
  }
  scene.add(g);
  return g;
}
function palm(x, z, s) {
  const y0 = height(x, z), g = new THREE.Group(); g.position.set(x, y0, z);
  const lean = (rand() - 0.5) * 1.5;
  const curve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(lean * 0.3, s * 3, 0), V(lean, s * 6, 0.2)]);
  mesh(new THREE.TubeGeometry(curve, 16, s * 0.22, 8), "#9a7a52", { parent: g });
  const top = curve.getPoint(1);
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(s * 0.5, s * 1.5, 0, s * 3.4); leaf.quadraticCurveTo(-s * 0.5, s * 1.5, 0, 0);
  const lg = new THREE.ShapeGeometry(leaf, 6);
  for (let k = 0; k < 9; k++) {
    const f = mesh(lg, mat(pick(["#3f8a2a", "#4f9a2f", "#5fae3a"]), { side: THREE.DoubleSide }), { parent: g, pos: top.toArray() });
    f.rotation.set(0, (k / 9) * Math.PI * 2, 0); f.rotateX(1.2 + rand() * 0.4);
  }
  scene.add(g);
}
function bush(x, z, s, flowerCol) {
  const y0 = height(x, z), g = new THREE.Group(); g.position.set(x, y0, z);
  const parts = [];
  for (let k = 0; k < 5; k++) {
    const p = V((rand() - 0.5) * s * 2.4, s * (0.5 + rand() * 0.45), (rand() - 0.5) * s * 1.7), r = s * (0.55 + rand() * 0.35);
    mesh(blob, pick(LEAF), { parent: g, pos: p.toArray(), scale: r });
    parts.push([p, r]);
  }
  if (flowerCol) { // blossoms dotted evenly over the outside of the bush
    const fg = new THREE.SphereGeometry(s * 0.1, 8, 6);
    let placed = 0;
    for (let tries = 0; tries < 200 && placed < 22; tries++) {
      const [c, r] = pick(parts), dir = V(rand() - 0.5, rand() * 0.9, rand() - 0.5).normalize();
      const p = c.clone().addScaledVector(dir, r * 0.97);
      if (parts.some(([c2, r2]) => c2 !== c && p.distanceTo(c2) < r2 * 0.95)) continue; // hidden inside another clump
      mesh(fg, mat(flowerCol, { roughness: 0.5, emissive: flowerCol, emissiveIntensity: 0.12 }), { parent: g, pos: p.toArray(), shadow: false });
      placed++;
    }
  }
  scene.add(g);
}
const clearOf = (x, z, r) => Math.abs(x - riverX(z)) > 4.5 + r && Math.hypot(x, z) > 9 + r;

fruitTree(-15, -1, 1.5, ["#e8632a", "#f0a030", "#d8402a"], 10);
fruitTree(-24, -18, 1.3, ["#d8402a", "#f0c040"]);
fruitTree(-9, -28, 1.2, ["#e8632a"]);
fruitTree(26, -14, 1.3, ["#d8402a", "#f0a030"]);
fruitTree(-30, 4, 1.1, ["#f0c040"]);
for (const [x, z, s] of [[-19, -10, 0.9], [-27, -34, 1], [23, 2, 0.95], [31, -30, 1.05], [-38, -12, 0.9], [6, -42, 0.9]]) palm(x, z, s);
const BUSH_COLS = ["#ff7aa8", "#ff9a3c", "#ffd23c", "#e85a9a", "#ffffff", "#b07ae8", null];
for (let i = 0; i < 46; i++) {
  const x = (rand() - 0.5) * 90, z = -55 + rand() * 50;
  if (clearOf(x, z, 1.5)) bush(x, z, 0.9 + rand() * 0.9, pick(BUSH_COLS));
}
for (const [x, z] of [[-11, 7], [-6, -9], [8, -7], [-17, 9], [7, 6]]) bush(x, z, 1.2, pick(BUSH_COLS.slice(0, 6)));

// grass and flowers (thousands, drawn efficiently)
{
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.6, 3).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({ roughness: 1 }), 9000);
  let n = 0;
  while (n < 9000) {
    const x = (rand() - 0.5) * 80, z = -40 + rand() * 64;
    if (!(Math.abs(x - riverX(z)) > 3.6)) continue;
    const s = 0.6 + rand() * 0.9;
    m.compose(V(x, height(x, z), z), q.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.5, rand() * 3, (rand() - 0.5) * 0.5)), V(s, s, s));
    grass.setMatrixAt(n, m); grass.setColorAt(n, c.setHSL(0.25 + rand() * 0.06, 0.65, 0.38 + rand() * 0.15)); n++;
  }
  scene.add(grass);

  const FL = ["#ffffff", "#ff7aa8", "#ffd23c", "#b07ae8", "#ff5a4a", "#ff9a3c", "#7ab0ff"];
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 5).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ roughness: 0.5 }), 2400);
  n = 0;
  while (n < 2400) {
    const x = (rand() - 0.5) * 80, z = -40 + Math.pow(rand(), 0.6) * 64;
    if (!(Math.abs(x - riverX(z)) > 4) || Math.hypot(x, z) < 3.5) continue;
    m.compose(V(x, height(x, z) + 0.3 + rand() * 0.25, z), q.identity(), V(1, 1, 1).multiplyScalar(0.7 + rand() * 0.8));
    fl.setMatrixAt(n, m); fl.setColorAt(n, c.set(pick(FL))); n++;
  }
  scene.add(fl);

  // grass and flowers continuing out into the distance, thinning gradually so there's no hard edge
  // (own random numbers, so the tree and everything else stay exactly where they are)
  let fs = 4242;
  const rf = () => ((fs = (fs * 16807) % 2147483647) - 1) / 2147483646;
  const inNear = (x, z) => Math.abs(x) < 40 && z > -40;          // already covered above
  const keep = (x, z) => {                                         // density fades with distance
    const d = Math.max(-40 - z, Math.abs(x) - 40, 0);
    return rf() < Math.max(0.22, 1 - d / 75);
  };
  const farGrass = new THREE.InstancedMesh(grass.geometry, grass.material, 30000);
  n = 0;
  while (n < 30000) {
    const x = (rf() - 0.5) * 360, z = 24 - Math.pow(rf(), 0.8) * 200;
    if (inNear(x, z) || Math.abs(x - riverX(z)) < 3.8 || !keep(x, z)) continue;
    const sc = 0.45 + rf() * 0.35; // short grass in the back // a bit bigger far away so it still reads
    m.compose(V(x, height(x, z), z), q.setFromEuler(new THREE.Euler((rf() - 0.5) * 0.5, rf() * 3, (rf() - 0.5) * 0.5)), V(sc, sc, sc));
    farGrass.setMatrixAt(n, m); farGrass.setColorAt(n, c.setHSL(0.25 + rf() * 0.06, 0.65, 0.38 + rf() * 0.15)); n++;
  }
  scene.add(farGrass);
  const farFl = new THREE.InstancedMesh(fl.geometry, fl.material, 4500);
  n = 0;
  while (n < 4500) {
    const x = (rf() - 0.5) * 230, z = 24 - rf() * 140;
    if (inNear(x, z) || Math.abs(x - riverX(z)) < 4.2 || !keep(x, z)) continue;
    m.compose(V(x, height(x, z) + 0.3 + rf() * 0.25, z), q.identity(), V(1, 1, 1).multiplyScalar(0.9 + rf()));
    farFl.setMatrixAt(n, m); farFl.setColorAt(n, c.set(FL[Math.floor(rf() * FL.length)])); n++;
  }
  scene.add(farFl);

  // white lilies in the foreground
  const petal = new THREE.Shape();
  petal.moveTo(0, 0); petal.quadraticCurveTo(0.18, 0.35, 0, 0.75); petal.quadraticCurveTo(-0.18, 0.35, 0, 0);
  const lilyGeo = new THREE.BufferGeometry();
  {
    const parts = [];
    for (let k = 0; k < 6; k++) parts.push(new THREE.ShapeGeometry(petal, 4).rotateX(-1.0).rotateY((k / 6) * Math.PI * 2));
    const pos = [], idx = []; let off = 0;
    for (const p of parts) {
      const a = p.attributes.position.array; pos.push(...a);
      p.index.array.forEach((i) => idx.push(i + off)); off += a.length / 3;
    }
    lilyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); lilyGeo.setIndex(idx); lilyGeo.computeVertexNormals();
  }
  const lilies = new THREE.InstancedMesh(lilyGeo, new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.12 }), 45);
  for (let i = 0; i < 45; i++) {
    const x = -16 + rand() * 18, z = 10 + rand() * 12;
    m.compose(V(x, height(x, z) + 0.45 + rand() * 0.3, z), q.setFromEuler(new THREE.Euler(0, rand() * 3, 0)), V(1, 1, 1).multiplyScalar(0.55 + rand() * 0.35));
    lilies.setMatrixAt(i, m);
  }
  scene.add(lilies);
}

// ---------- The great tree ----------
const CROWN_C = V(0, 9.9, 0); // raised so the branches show underneath
const crown = [];
{
  // its own random numbers, so the rest of the garden stays the same
  let bs = 77;
  const rb = () => ((bs = (bs * 16807) % 2147483647) - 1) / 2147483646;
  // bark: a painted texture of grooves and highlights
  const barkTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#7a5636"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) {
      const px = rb() * 256, w = 2 + rb() * 6, dark = rb() < 0.6;
      x.strokeStyle = dark ? `rgba(50,30,15,${0.35 + rb() * 0.35})` : `rgba(190,150,100,${0.2 + rb() * 0.25})`;
      x.lineWidth = w; x.beginPath(); x.moveTo(px, -10);
      for (let y = 0; y <= 266; y += 16) x.lineTo(px + Math.sin(y * 0.05 + i) * 6, y);
      x.stroke();
    }
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(40,25,10,${0.2 + rb() * 0.3})`; x.fillRect(rb() * 256, rb() * 256, 2 + rb() * 5, 1 + rb() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const barkMat = new THREE.MeshStandardMaterial({ color: "#7a5636", roughness: 0.9 }); // plain, smooth bark
  // a tube that gets thinner along its length
  const taper = (curve, r0, r1, segs = 20, radial = 10) => {
    const g = new THREE.TubeGeometry(curve, segs, 1, radial, false), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const c = curve.getPointAt(i / segs), r = lerp(r0, r1, i / segs);
      for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); }
    }
    g.computeVertexNormals();
    return g;
  };
  // trunk: flared at the base, with twisting ridges
  const prof = [[2.3, 0], [1.6, 0.25], [1.15, 0.8], [0.98, 2], [0.88, 3.4], [0.8, 4.6], [0.7, 5.6], [0, 5.8]].map(([a2, b2]) => new THREE.Vector2(a2, b2));
  const trunkGeo = new THREE.LatheGeometry(prof, 40);
  {
    const p = trunkGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ang = Math.atan2(z, x);
      const k = 1; // smooth trunk (no ridges)
      p.setXYZ(i, x * k, y, z * k);
    }
    trunkGeo.computeVertexNormals();
  }
  mesh(trunkGeo, barkMat);
  // branching limbs: each splits into smaller branches, down to fine twigs
  const twigEnds = [];
  const grow = (start, dir, len, r, depth) => {
    const d = dir.clone().normalize();
    const side = V(rb() - 0.5, 0, rb() - 0.5).multiplyScalar(0.5);
    const mid = start.clone().addScaledVector(d, len * 0.5).add(side).add(V(0, len * 0.08, 0));
    const end = start.clone().addScaledVector(d, len).add(side.multiplyScalar(1.6)).add(V(0, len * 0.18, 0));
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    mesh(taper(curve, r, r * 0.6, depth > 1 ? 16 : 8, depth > 1 ? 10 : 6), barkMat, { shadow: depth > 0 });
    if (depth === 0) { twigEnds.push(end); return; }
    const kids = depth === 3 ? 3 : 2 + (rb() < 0.5 ? 1 : 0);
    for (let i = 0; i < kids; i++) {
      const t = 0.45 + (i / kids) * 0.5 + rb() * 0.08;
      const p = curve.getPointAt(Math.min(0.98, t)), tan = curve.getTangentAt(Math.min(0.98, t));
      const out = V(tan.x + (rb() - 0.5) * 1.4, tan.y + 0.25 + rb() * 0.4, tan.z + (rb() - 0.5) * 1.4);
      grow(p, out, len * (0.55 + rb() * 0.15), r * 0.6, depth - 1);
    }
  };
  for (let k = 0; k < 7; k++) {
    const a2 = (k / 7) * Math.PI * 2 + rb() * 0.4, h = 3.9 + rb() * 1.2;
    grow(V(Math.cos(a2) * 0.4, h, Math.sin(a2) * 0.4), V(Math.cos(a2) * 1.1, 0.55 + rb() * 0.25, Math.sin(a2) * 0.9), 4.0 + rb() * 0.9, 0.45, 3);
  }
  grow(V(0, 5.4, 0), V(0.1, 1, -0.1), 2.6, 0.45, 3); // the leader, straight up the middle
  for (let i = 0; i < 30; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand());
    const p = V(Math.cos(a) * d * 5.0, CROWN_C.y + (rand() - 0.25) * 3.4, Math.sin(a) * d * 3.6);
    const r = 1.9 + rand() * 1.0;
    mesh(blobFine, pick(LEAF), { pos: p.toArray(), scale: r });
    crown.push([p, r]);
  }
  // individual leaves: scattered over the crown and in bunches at the branch tips
  {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.bezierCurveTo(0.42, 0.15, 0.38, 0.75, 0, 1); shape.bezierCurveTo(-0.38, 0.75, -0.42, 0.15, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(shape, 5);
    const spots = [];
    const nearApple = (p) => p.z > -1.5 && [...FRUIT, FORBIDDEN].some((f) => Math.hypot(p.x - f.x, p.y - f.y) < (f === FORBIDDEN ? 1.8 : 0.95)); // a few leaves overlap the apples' edges so they look tucked in
    for (let i = 0; i < 4800; i++) {
      const [c, r] = crown[Math.floor(rb() * crown.length)];
      const dir = V(rb() - 0.5, rb() - 0.35, rb() - 0.5).normalize();
      const p = c.clone().addScaledVector(dir, r * (0.95 + rb() * 0.06));
      if (crown.some(([c2, r2]) => c2 !== c && p.distanceTo(c2) < r2 * 0.92) || nearApple(p)) continue;
      spots.push([p, dir]);
    }
    for (const e of twigEnds) {
      for (let k = 0; k < 26; k++) {
        const dir = V(rb() - 0.5, rb() * 0.8 - 0.2, rb() - 0.5).normalize();
        const p = e.clone().addScaledVector(dir, 0.15 + rb() * 0.35);
        if (!nearApple(p)) spots.push([p, dir]);
      }
    }
    const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), spots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), c = new THREE.Color();
    const LEAF_COLS = ["#2f7a24", "#3f8a2a", "#5fb53a", "#8ad458", "#a8e070", "#6cc040"];
    spots.forEach(([p, dir], i) => {
      // each leaf lies flat-ish: its tip points sideways (horizontal or diagonal), its face turned up toward the light
      let hx = dir.x + (rb() - 0.5) * 0.8, hz = dir.z + (rb() - 0.5) * 0.8;
      if (Math.hypot(hx, hz) < 0.2) { const a = rb() * Math.PI * 2; hx = Math.cos(a); hz = Math.sin(a); }
      const tip = V(hx, (rb() - 0.5) * 0.9, hz).normalize();                    // at most about 25° up or down
      const want = V(0, 0.6, 0).add(dir).normalize();                              // half up, half outward, so you see the leaf
      const face = want.addScaledVector(tip, -want.dot(tip)).normalize()
        .applyAxisAngle(tip, (rb() - 0.5) * 0.9);                                 // rolled a little either way
      const side = new THREE.Vector3().crossVectors(tip, face);
      q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, tip, face));
      const sc = 0.5 + rb() * 0.3;
      m.compose(p, q, V(sc, sc, sc));
      leaves.setMatrixAt(i, m);
      leaves.setColorAt(i, c.set(LEAF_COLS[Math.floor(rb() * LEAF_COLS.length)]));
    });
    leaves.castShadow = true;
    scene.add(leaves);
  }
  // little blossoms and fruit dotted over the crown
  for (let i = 0; i < 90; i++) {
    const [c, r] = pick(crown), dir = V(rand() - 0.5, rand() - 0.1, rand() - 0.5).normalize();
    const p = c.clone().addScaledVector(dir, r * 0.97);
    if (crown.some(([c2, r2]) => c2 !== c && p.distanceTo(c2) < r2 * 0.95)) continue;
    const blossom = rand() < 0.5;
    mesh(new THREE.SphereGeometry(blossom ? 0.14 : 0.2, 8, 6), mat(blossom ? pick(["#ffffff", "#ffc4dc"]) : "#d8402a", { roughness: 0.4 }), { pos: p.toArray(), shadow: false });
  }
}

// ---------- Apples (clickable) ----------
function appleGeometry() {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r2 = x * x + z * z;
    if (y > 0) y -= 0.3 * Math.exp(-r2 / 0.04); else y += 0.15 * Math.exp(-r2 / 0.03);
    const k = 1 + 0.07 * y; p.setXYZ(i, x * k, y * 0.9, z * k);
  }
  g.computeVertexNormals();
  return g;
}
const APPLE_GEO = appleGeometry();
const labels = document.getElementById("labels");
const hitMat = new THREE.MeshBasicMaterial({ visible: false });
const apples = [], clickable = [];
function makeApple(f, golden) {
  const r = golden ? 0.85 : 0.55;
  const g = new THREE.Group();
  const material = golden
    ? new THREE.MeshStandardMaterial({ color: "#ffc93c", metalness: 0.6, roughness: 0.25, emissive: "#ff9a00", emissiveIntensity: 0.45 })
    : new THREE.MeshStandardMaterial({ color: "#d42a22", roughness: 0.3, emissive: "#000000" });
  const body = mesh(APPLE_GEO, material, { parent: g });
  mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.4, 6), "#5a3a1c", { parent: body, pos: [0.04, 0.85, 0], rot: [0, 0, 0.2] });
  const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.25, 0.25, 0, 0.6); leaf.quadraticCurveTo(-0.25, 0.25, 0, 0);
  mesh(new THREE.ShapeGeometry(leaf), mat("#4fae3a", { side: THREE.DoubleSide }), { parent: body, pos: [0.08, 0.9, 0], rot: [0.4, 0, -1.1] });
  g.scale.setScalar(r);
  // nestle it into the front of the crown
  let z = 10;
  const p = V(f.x, f.y, z);
  while (z > -2 && !crown.some(([c, rr]) => p.set(f.x, f.y, z).distanceTo(c) < rr * 0.95)) z -= 0.05;
  if (z <= -2) z = 2.5;
  // push it forward until no part of the crown is between it and the viewer
  let front = z + r * 1.25;
  // check from every angle people can look from (the camera turns about 20° each way)
  const eyes = [-0.35, -0.17, 0, 0.17, 0.35].map((az) => V(Math.sin(az) * 28, 8, Math.cos(az) * 28));
  for (let k = 0; k < 60; k++) {
    const pos = V(f.x, f.y, front);
    const blocked = eyes.some((eye) => {
      const dir = eye.clone().sub(pos).normalize();
      return crown.some(([c, rr]) => { const tc = c.clone().sub(pos).dot(dir); return tc > 0 && c.distanceTo(pos.clone().addScaledVector(dir, tc)) < rr + r * 1.1; });
    });
    if (!blocked) break;
    front += 0.1;
  }
  g.position.set(f.x, f.y, golden ? front : front - r * 0.7); // nestled a little into the leaves
  scene.add(g);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), hitMat); g.add(hit);
  if (golden) {
    const light = new THREE.PointLight(0xffc040, 6, 7); g.add(light);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(4.5); g.add(glow);
  }
  const label = document.createElement(golden ? "button" : "a");
  label.className = "label" + (golden ? " golden" : "");
  label.textContent = f.label;
  if (!golden) label.href = f.href;
  label.style.pointerEvents = "auto";
  labels.appendChild(label);
  const apple = { f, g, body, material, label, golden, r, base: g.position.clone(), hover: 0, phase: rand() * 6 };
  hit.userData.apple = apple; clickable.push(hit); apples.push(apple);
  label.addEventListener("mouseenter", () => (hovered = apple));
  label.addEventListener("mouseleave", () => (hovered = null));
  if (golden) label.addEventListener("click", () => pluck());
  return apple;
}
function glowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
FRUIT.forEach((f) => makeApple(f, false));
const goldenApple = makeApple(FORBIDDEN, true);

// ---------- Animals ----------
const animals = [], critters = [];
function deer(x, z, rotY, s = 1) {
  const g = new THREE.Group(), C = "#c98a4b", W = "#f6ead6";
  mesh(new THREE.CapsuleGeometry(0.45, 1.3, 6, 12), C, { parent: g, pos: [0, 1.5, 0], rot: [0, 0, Math.PI / 2] });
  mesh(new THREE.SphereGeometry(0.3, 10, 8), W, { parent: g, pos: [-0.95, 1.65, 0] });
  const neck = new THREE.Group(); neck.position.set(0.75, 1.75, 0); g.add(neck);
  mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 10), C, { parent: neck, pos: [0.22, 0.4, 0], rot: [0, 0, -0.45] });
  const head = new THREE.Group(); head.position.set(0.45, 0.95, 0); neck.add(head);
  mesh(new THREE.SphereGeometry(0.28, 12, 10), C, { parent: head });
  mesh(new THREE.ConeGeometry(0.15, 0.45, 10), C, { parent: head, pos: [0.33, -0.08, 0], rot: [0, 0, -Math.PI / 2] });
  mesh(new THREE.SphereGeometry(0.06, 8, 6), "#222", { parent: head, pos: [0.56, -0.08, 0] });
  for (const s2 of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.09, 0.35, 8), C, { parent: head, pos: [-0.08, 0.28, s2 * 0.2], rot: [s2 * 0.6, 0, 0] });
    mesh(new THREE.SphereGeometry(0.045, 6, 6), "#111", { parent: head, pos: [0.15, 0.08, s2 * 0.22] });
    const ant = new THREE.CatmullRomCurve3([V(0, 0.2, s2 * 0.1), V(-0.05, 0.6, s2 * 0.25), V(-0.25, 0.95, s2 * 0.3)]);
    mesh(new THREE.TubeGeometry(ant, 6, 0.035, 5), "#8a6a48", { parent: head });
    mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 5), "#8a6a48", { parent: head, pos: [0.02, 0.62, s2 * 0.24], rot: [0, 0, -0.7] });
  }
  for (const [lx, lz] of [[0.55, 0.2], [0.55, -0.2], [-0.6, 0.2], [-0.6, -0.2]]) mesh(new THREE.CylinderGeometry(0.07, 0.05, 1.3, 6), C, { parent: g, pos: [lx, 0.65, lz] });
  for (let k = 0; k < 10; k++) { // flat white spots on the coat
    const side = rand() < 0.5 ? -1 : 1, px = -0.7 + rand() * 1.3, py = 1.62 + rand() * 0.22;
    mesh(new THREE.SphereGeometry(0.065, 10, 6), W, { parent: g, pos: [px, py, side * (Math.sqrt(Math.max(0, 0.45 * 0.45 - (py - 1.5) ** 2)) + 0.005)], scale: [1, 0.8, 0.12], shadow: false });
  }
  g.position.set(x, height(x, z), z); g.rotation.y = rotY; g.scale.setScalar(s);
  scene.add(g); g.userData.critter = "deer"; critters.push(g);
  animals.push((t) => { neck.rotation.z = -0.15 - 0.55 * Math.max(0, Math.sin(t * 0.4 + x)); });
}
function horse(x, z, rotY) {
  const g = new THREE.Group(), C = "#f7f5f0", M = "#e8e2d4";
  mesh(new THREE.CapsuleGeometry(0.6, 1.6, 6, 12), C, { parent: g, pos: [0, 1.9, 0], rot: [0, 0, Math.PI / 2] });
  mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.3, 10), C, { parent: g, pos: [1.25, 2.6, 0], rot: [0, 0, -0.6] });
  const head = new THREE.Group(); head.position.set(1.75, 3.15, 0); g.add(head);
  mesh(new THREE.BoxGeometry(0.85, 0.38, 0.36, 2, 2, 2), C, { parent: head, pos: [0.25, -0.12, 0], rot: [0, 0, -0.5] });
  for (const s2 of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.08, 0.3, 6), C, { parent: head, pos: [-0.12, 0.25, s2 * 0.12] });
    mesh(new THREE.SphereGeometry(0.05, 6, 5), "#222", { parent: head, pos: [0.1, 0.02, s2 * 0.19] });
  }
  for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), M, { parent: g, pos: [0.85 + k * 0.17, 2.35 + k * 0.17, 0], rot: [0, 0, 0.9] });
  for (const [lx, lz] of [[0.75, 0.25], [0.75, -0.25], [-0.8, 0.25], [-0.8, -0.25]]) {
    mesh(new THREE.CylinderGeometry(0.11, 0.08, 1.6, 8), C, { parent: g, pos: [lx, 0.8, lz] });
    mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 8), "#7a7064", { parent: g, pos: [lx, 0.06, lz] });
  }
  const tail = new THREE.Group(); tail.position.set(-1.2, 2.2, 0); g.add(tail);
  mesh(new THREE.CapsuleGeometry(0.1, 0.9, 4, 8), M, { parent: tail, pos: [-0.2, -0.45, 0], rot: [0, 0, -0.35] });
  g.position.set(x, height(x, z), z); g.rotation.y = rotY;
  scene.add(g); g.userData.critter = "horse"; critters.push(g);
  animals.push((t) => { tail.rotation.x = Math.sin(t * 2.2) * 0.35; head.rotation.z = Math.sin(t * 0.5) * 0.12; });
}
function swan(offset, speed) {
  const g = new THREE.Group(), C = "#ffffff";
  mesh(new THREE.SphereGeometry(0.6, 14, 10), C, { parent: g, scale: [1.3, 0.6, 0.8] });
  for (const s2 of [-1, 1]) mesh(new THREE.SphereGeometry(0.5, 10, 8), C, { parent: g, pos: [-0.15, 0.25, s2 * 0.3], scale: [1.1, 0.45, 0.5], rot: [s2 * 0.4, 0, 0.3] });
  const neck = new THREE.CatmullRomCurve3([V(0.55, 0.1, 0), V(0.85, 0.6, 0), V(0.6, 1.1, 0), V(0.8, 1.4, 0)]);
  mesh(new THREE.TubeGeometry(neck, 16, 0.11, 8), C, { parent: g });
  mesh(new THREE.SphereGeometry(0.15, 10, 8), C, { parent: g, pos: [0.85, 1.42, 0] });
  mesh(new THREE.ConeGeometry(0.07, 0.3, 8), "#ff8a2a", { parent: g, pos: [1.07, 1.38, 0], rot: [0, 0, -Math.PI / 2 - 0.3] });
  scene.add(g); g.userData.critter = "swan"; critters.push(g);
  animals.push((t) => {
    const z = ((offset + t * speed) % 70 + 70) % 70 - 40;
    g.position.set(riverX(z) + Math.sin(z * 0.3) * 0.8, -0.2 + Math.sin(t * 1.5 + offset) * 0.04, z);
    const dx = riverX(z + 0.5) - riverX(z);
    g.rotation.y = Math.atan2(-0.5 * Math.sign(speed), dx * Math.sign(speed)) ;
  });
}
function rabbit(x, z, rotY, col, size = 1) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  mesh(new THREE.SphereGeometry(0.35, 12, 10), col, { parent: body, pos: [0, 0.35, 0], scale: [1.2, 1, 1] });
  mesh(new THREE.SphereGeometry(0.22, 10, 8), col, { parent: body, pos: [0.38, 0.6, 0] });
  for (const s2 of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.05, 0.35, 4, 6), col, { parent: body, pos: [0.32, 0.95, s2 * 0.08], rot: [s2 * 0.2, 0, 0.25] });
  mesh(new THREE.SphereGeometry(0.1, 8, 6), "#ffffff", { parent: body, pos: [-0.42, 0.42, 0] });
  mesh(new THREE.SphereGeometry(0.035, 6, 5), "#222", { parent: body, pos: [0.5, 0.66, 0.12] });
  g.position.set(x, height(x, z), z); g.rotation.y = rotY; g.scale.setScalar(size);
  scene.add(g); g.userData.critter = "rabbit"; critters.push(g);
  animals.push((t) => { const k = Math.max(0, Math.sin(t * 3 + x)); body.position.y = k * k * 0.35 * (Math.sin(t * 0.5 + z) > 0.3 ? 1 : 0); });
}
const BIRD_COLS = [["#e8302a", "#ffb020"], ["#1f8fff", "#30e0d0"], ["#ffcc00", "#ff6a1a"], ["#9b3cff", "#ff4fb0"], ["#18c060", "#ffe040"], ["#ff4f8b", "#5ac8ff"]];
function bird(i) {
  const g = new THREE.Group(), [C, WC] = BIRD_COLS[i % BIRD_COLS.length];
  mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(C, { roughness: 0.5, emissive: C, emissiveIntensity: 0.25 }), { parent: g, scale: [1.6, 0.6, 0.6], shadow: false });
  mesh(new THREE.ConeGeometry(0.07, 0.25, 6), "#f0a030", { parent: g, pos: [0.55, 0, 0], rot: [0, 0, -Math.PI / 2], shadow: false });
  const wings = [];
  for (const s2 of [-1, 1]) {
    const w = new THREE.Group(); g.add(w);
    mesh(new THREE.BoxGeometry(0.4, 0.04, 1.2), mat(WC, { roughness: 0.5, emissive: WC, emissiveIntensity: 0.25 }), { parent: w, pos: [0, 0, s2 * 0.6], shadow: false });
    wings.push([w, s2]);
  }
  scene.add(g);
  const R = 18 + i * 5, H = 17 + (i % 3) * 3, sp = 0.12 + i * 0.02, ph = i * 1.7;
  animals.push((t) => {
    const a = ph + t * sp;
    g.position.set(Math.cos(a) * R, H + Math.sin(t + i) * 1.2, -12 + Math.sin(a) * R * 0.6);
    g.rotation.y = -a - Math.PI / 2 + Math.PI;
    for (const [w, s2] of wings) w.rotation.x = s2 * Math.sin(t * 7 + i) * 0.6;
  });
}
function butterfly(i) {
  const g = new THREE.Group(), col = pick(["#ffd23c", "#ff7aa8", "#7ab0ff", "#ff9a3c", "#b07ae8"]);
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.3, 0.35, 0.4, -0.05, 0, -0.2);
  const wg = new THREE.ShapeGeometry(wingShape, 6);
  const wings = [];
  for (const s2 of [-1, 1]) {
    const w = mesh(wg, mat(col, { side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.2 }), { parent: g, shadow: false });
    w.scale.x = s2; wings.push([w, s2]);
  }
  scene.add(g);
  const cx = (rand() - 0.5) * 24, cz = 2 + rand() * 14;
  animals.push((t) => {
    const a = t * 0.4 + i * 2;
    g.position.set(cx + Math.sin(a) * 3, 1.4 + Math.sin(a * 2.3) * 0.6, cz + Math.sin(a * 0.7) * 2.5);
    g.rotation.y = a;
    for (const [w, s2] of wings) w.rotation.y = s2 * Math.sin(t * 14 + i) * 0.9;
  });
}
deer(-9, 6, -0.4, 1.05); deer(-13, -5, 0.6, 0.9);
horse(18, -9, 3.0); // on the far side of the river
swan(0, 1.2); swan(25, 1.2); swan(48, -0.9);
rabbit(-4, 11, 0.5, "#c8a27a"); rabbit(3.5, 12, 2.4, "#e8e0d4"); rabbit(-1.5, 14, -0.3, "#a8825c");
// more bunnies out in the open meadow at the back left
rabbit(-30, -68, 0.9, "#e8e0d4", 1.15); rabbit(-38, -72, -0.6, "#c8a27a", 1.15); rabbit(-22, -74, 2.0, "#a8825c", 1.15);
rabbit(-46, -66, 1.6, "#d8c8b0", 1.15); rabbit(-34, -80, -1.2, "#c8a27a", 1.15);
for (let i = 0; i < 6; i++) bird(i);
for (let i = 0; i < 10; i++) butterfly(i);

// ---------- Background extras (own random numbers so nothing else moves) ----------
{
  let es = 9090;
  const re = () => ((es = (es * 16807) % 2147483647) - 1) / 2147483646;
  const pk = (arr) => arr[Math.floor(re() * arr.length)];
  const okSpot = (x, z) => Math.abs(x - riverX(z)) > 7;

  // small butterflies fluttering over the far meadow
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.3, 0.35, 0.4, -0.05, 0, -0.2);
  const wg = new THREE.ShapeGeometry(wingShape, 6);
  for (let i = 0; i < 26; i++) {
    const col = pk(["#ffd23c", "#ff7aa8", "#7ab0ff", "#ff9a3c", "#b07ae8", "#ffffff"]);
    const g = new THREE.Group(), wings = [];
    for (const s2 of [-1, 1]) {
      const w = mesh(wg, mat(col, { side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.3 }), { parent: g, shadow: false });
      w.scale.x = s2; wings.push([w, s2]);
    }
    g.scale.setScalar(0.8 + re() * 0.5);
    scene.add(g);
    const cx = (re() - 0.5) * 120, cz = -22 - re() * 50, ph = re() * 10, sp = 0.3 + re() * 0.3, h = 1.2 + re() * 2.5;
    animals.push((t) => {
      const a = t * sp + ph;
      g.position.set(cx + Math.sin(a) * 5, height(cx, cz) + h + Math.sin(a * 2.3) * 0.8, cz + Math.sin(a * 0.7) * 4);
      g.rotation.y = a;
      for (const [w, s2] of wings) w.rotation.y = s2 * Math.sin(t * 14 + ph) * 0.9;
    });
  }
}

// floating pollen
const pollen = (() => {
  const n = 170, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([(rand() - 0.5) * 50, rand() * 14, (rand() - 0.5) * 40], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), color: 0xffe68a, size: 0.22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts);
  return pts;
})();

// mystical glowing motes: soft lights in gold, mint and white that wander and twinkle, thickest around the tree
const makeMotes = (n, size, glow) => {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = [];
  const tints = [[1, 0.82, 0.38], [0.6, 1, 0.65], [1, 0.95, 0.7], [0.9, 0.7, 1]];
  for (let i = 0; i < n; i++) {
    const near = i < n * 0.45; // nearly half drift around the big tree
    const x = near ? (rand() - 0.5) * 16 : (rand() - 0.5) * 70;
    const z = near ? (rand() - 0.5) * 12 : (rand() - 0.5) * 50 - 6;
    const y = near ? 2 + rand() * 14 : 0.5 + rand() * 10;
    pos.set([x, y, z], i * 3);
    const c = tints[Math.floor(rand() * tints.length)]; col.set(c, i * 3);
    seed.push({ x, y, z, c, ph: rand() * 100, sp: 0.15 + rand() * 0.35, r: 0.4 + rand() * 1.4, tw: 0.6 + rand() * 1.6 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), vertexColors: true, size, transparent: true, opacity: glow, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts);
  return (t) => {
    const P = g.attributes.position, C = g.attributes.color;
    for (let i = 0; i < n; i++) {
      const m = seed[i], a = t * m.sp + m.ph;
      P.setXYZ(i, m.x + Math.sin(a) * m.r, m.y + Math.sin(a * 0.8 + 1.3) * m.r * 0.6, m.z + Math.cos(a * 0.9) * m.r);
      const b = 0.35 + 0.95 * Math.pow(0.5 + 0.5 * Math.sin(t * m.tw + m.ph), 2); // slow twinkle
      C.setXYZ(i, m.c[0] * b, m.c[1] * b, m.c[2] * b);
    }
    P.needsUpdate = true; C.needsUpdate = true;
  };
};
// most are tiny specks; a few are larger soft lights
const moteSets = [makeMotes(230, 0.32, 1), makeMotes(90, 0.75, 0.9)];
const motes = (t) => moteSets.forEach((m) => m(t));

// ---------- Mouse and clicks (only the fruit reacts) ----------
const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
let hovered = null;
function pickApple(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ptr, camera);
  const h = raycaster.intersectObjects(clickable, false)[0];
  return h ? h.object.userData.apple : null;
}
renderer.domElement.addEventListener("pointermove", (e) => {
  hovered = pickApple(e);
  renderer.domElement.classList.toggle("hot", !!hovered);
});
let downAt = null;
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("click", (e) => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return; // that was a drag
  const a = pickApple(e);
  if (!a) return;
  if (a.golden) pluck(); else window.location.href = a.f.href;
});


// ---------- Click an animal: a rustle of leaves, a line from our essays, and a little heart ----------
// Only lines the team quoted in its essays.
const QUOTES = {
  deer: [
    ["Which way I fly is Hell; myself am Hell.", "Paradise Lost, Book IV"],
    ["And reasonings, though through mazes, lead me still / But to my own conviction.", "Paradise Lost, Book X"],
    ["I do not portray being: I portray passing.", "Montaigne, Essays"],
  ],
  rabbit: [
    ["Evil, be thou my good.", "Paradise Lost, Book IV"],
    ["Serpent, thy overpraising leaves in doubt / The virtue of that fruit, in thee first proved.", "Paradise Lost, Book IX"],
    ["Hadst thou been firm and fixed in thy dissent, / Neither had I transgressed, nor thou with me.", "Paradise Lost, Book IX"],
    ["With practice and renunciation / it can be done.", "Bhagavad Gita"],
  ],
  swan: [
    ["The world was all before them, where to choose / Their place of rest, and Providence their guide.", "Paradise Lost, Book XII"],
    ["They hand in hand with wand’ring steps and slow, / Through Eden took their solitary way.", "Paradise Lost, Book XII"],
    ["A paradise within thee, happier far.", "Paradise Lost, Book XII"],
    ["Some natural tears they dropped, but wiped them soon.", "Paradise Lost, Book XII"],
  ],
  horse: [
    ["God left free the will; for what obeys / Reason is free; and reason he made right.", "Paradise Lost, Book IX"],
    ["On me, me only, as the source and spring / Of all corruption, all the blame lights due.", "Paradise Lost, Book X"],
    ["Disdain forbids me, and my dread of shame.", "Paradise Lost, Book IV"],
    ["In wand’ring mazes lost.", "Paradise Lost, Book II"],
  ],
};
const NAMES = { deer: "A deer in Eden", rabbit: "A rabbit in the grass", swan: "A swan on the river", horse: "The white horse" };
const seen = { deer: 0, rabbit: 0, swan: 0, horse: 0 };
const egg = document.createElement("div"); egg.className = "egg"; egg.setAttribute("role", "status"); egg.hidden = true;
document.body.appendChild(egg);
let eggTimer;
function pickCritter(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ptr, camera);
  let o = raycaster.intersectObjects(critters, true)[0]?.object;
  while (o && !o.userData.critter) o = o.parent;
  return o || null;
}
function hearts(x, y) {
  for (let i = 0; i < 3; i++) {
    const h = document.createElement("span");
    h.className = "pet-heart"; h.setAttribute("aria-hidden", "true");
    h.innerHTML = '<svg viewBox="0 0 24 22"><path d="M12 21s-8.5-5.3-10.6-10.4C-.2 6.4 2.6 1.5 7 1.5c2.3 0 3.9 1.2 5 2.9 1.1-1.7 2.7-2.9 5-2.9 4.4 0 7.2 4.9 5.6 9.1C20.5 15.7 12 21 12 21z"/></svg>';
    h.style.left = x + (i - 1) * 16 + (Math.random() * 10 - 5) + "px"; h.style.top = y - 10 + "px";
    h.classList.add("abc"[i]);
    h.style.animationDelay = i * 0.16 + "s";
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 3200);
  }
}
function showEgg(g, x, y) {
  const kind = g.userData.critter, list = QUOTES[kind], [q, src] = list[seen[kind]++ % list.length];
  const lines = q.split(" / ").map((l) => l.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))).join("<br>");
  const cite = src.replace("Paradise Lost", "<em>Paradise Lost</em>").replace("Bhagavad Gita", "<em>Bhagavad Gita</em>").replace("Essays", "<em>Essays</em>");
  egg.innerHTML = `<span class="egg-k">${NAMES[kind]}</span><span class="egg-q">“${lines}”</span><span class="egg-s">${cite}</span>`;
  egg.hidden = false; egg.classList.remove("show");
  const w = Math.min(460, innerWidth - 24);
  egg.style.left = Math.max(12, Math.min(innerWidth - w - 12, x - w / 2)) + "px";
  egg.style.top = Math.max(76, Math.min(innerHeight - 190, y - 190)) + "px";
  void egg.offsetWidth; egg.classList.add("show");
  clearTimeout(eggTimer); eggTimer = setTimeout(() => egg.classList.remove("show"), 7000);
  hearts(x, y);
  if (window.gardenRustle) window.gardenRustle();
  // a little happy hop
  const y0 = g.userData.y0 ?? (g.userData.y0 = g.position.y), t0 = performance.now();
  const hop = (now) => { const p = Math.min(1, (now - t0) / 500); if (kind !== "swan") g.position.y = y0 + Math.sin(p * Math.PI) * (kind === "horse" ? 0.4 : 0.5); if (p < 1) requestAnimationFrame(hop); else if (kind !== "swan") g.position.y = y0; };
  requestAnimationFrame(hop);
}
renderer.domElement.addEventListener("pointermove", (e) => { if (!hovered && pickCritter(e)) renderer.domElement.classList.add("hot"); });
renderer.domElement.addEventListener("click", (e) => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  if (pickApple(e)) return;
  const g = pickCritter(e);
  if (g) showEgg(g, e.clientX, e.clientY); else egg.classList.remove("show");
});


// ---------- Golden apple hunt: five little golden apples hidden around the garden ----------
const HUNT_SPOTS = [ // [x, z, lift] — where each one hides
  [-7.2, 9.4, 0.3],     // in the grass near the deer
  [-13.2, 0.6, 0.3],    // at the foot of the orange tree on the left
  [11.4, 6.2, 0.3],     // on the riverbank
  [19.6, -5.2, 0.3],    // across the river, near the white horse
  [2.4, -2.6, 0.3],     // peeking out from behind the big tree
];
const HUNT_KEY = "garden-golden-apples";
let huntFound = [];
try { huntFound = JSON.parse(localStorage.getItem(HUNT_KEY) || "[]"); } catch (e) {}
const goldMat = new THREE.MeshStandardMaterial({ color: "#f2c230", emissive: "#d99a10", emissiveIntensity: 0.55, metalness: 0.55, roughness: 0.28 });
const goldens = HUNT_SPOTS.map(([x, z, lift], i) => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), goldMat); body.scale.set(1, 0.92, 1); body.castShadow = true; g.add(body);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.16, 6), new THREE.MeshStandardMaterial({ color: "#5a3a22" })); stem.position.y = 0.32; stem.rotation.z = 0.2; g.add(stem);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: "#4e8a3e" })); leaf.scale.set(1.6, 0.35, 0.8); leaf.position.set(0.1, 0.36, 0); leaf.rotation.z = -0.4; g.add(leaf);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: "#ffd65a", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(1.5); g.add(halo);
  const y0 = height(x, z) + lift; g.position.set(x, y0, z);
  g.userData.golden = i; g.visible = !huntFound.includes(i);
  scene.add(g);
  animals.push((t) => { if (!g.visible) return; g.position.y = y0 + Math.sin(t * 1.6 + i) * 0.06; g.rotation.y = t * 0.6 + i; halo.material.opacity = 0.35 + 0.25 * Math.sin(t * 2.4 + i * 1.3); });
  return g;
});
const huntUI = document.createElement("div");
huntUI.className = "hunt"; huntUI.setAttribute("role", "status");
huntUI.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="11.5" r="7" fill="#f2c230"/><path d="M10 4.5v-3" stroke="#5a3a22" stroke-width="1.4"/><ellipse cx="13" cy="3.6" rx="2.6" ry="1.1" fill="#4e8a3e" transform="rotate(-25 13 3.6)"/></svg><span class="hunt-n"></span><span class="hunt-hint">golden apples are hidden in the garden</span>`;
document.body.appendChild(huntUI);
const huntDone = document.createElement("div");
huntDone.className = "hunt-done"; huntDone.hidden = true; huntDone.setAttribute("role", "dialog"); huntDone.setAttribute("aria-label", "You found every golden apple");
huntDone.innerHTML = `<div class="hd-card"><p class="hd-k">All five golden apples found</p><p class="hd-q">“A paradise within thee, happier far.”</p><p class="hd-s"><em>Paradise Lost</em>, Book XII</p><div class="hd-b"><button type="button" class="hd-stay">Keep exploring</button><button type="button" class="hd-again">Hunt again</button></div></div>`;
document.body.appendChild(huntDone);
function huntCount() { huntUI.querySelector(".hunt-n").textContent = `${huntFound.length} / ${goldens.length}`; huntUI.classList.toggle("complete", huntFound.length === goldens.length); }
huntCount();
function sparkle(x, y) {
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("span"); s.className = "hunt-spark sp" + (i % 4); s.setAttribute("aria-hidden", "true");
    s.style.left = x + "px"; s.style.top = y + "px"; s.style.animationDelay = (i * 0.04).toFixed(2) + "s";
    s.style.rotate = i * 45 + "deg";
    document.body.appendChild(s); setTimeout(() => s.remove(), 1400);
  }
}
function pickGolden(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ptr, camera);
  let o = raycaster.intersectObjects(goldens.filter((g) => g.visible), true).find((h) => !h.object.isSprite)?.object;
  while (o && o.userData.golden === undefined) o = o.parent;
  return o || null;
}
function findGolden(g, x, y) {
  const i = g.userData.golden;
  if (huntFound.includes(i)) return;
  huntFound.push(i);
  try { localStorage.setItem(HUNT_KEY, JSON.stringify(huntFound)); } catch (e) {}
  sparkle(x, y);
  if (window.gardenChime) window.gardenChime(huntFound.length === goldens.length);
  const t0 = performance.now(), s0 = g.scale.x;
  const pop = (now) => { const p = Math.min(1, (now - t0) / 450); g.scale.setScalar(s0 * (1 + p * 0.8) * (1 - p)); if (p < 1) requestAnimationFrame(pop); else g.visible = false; };
  requestAnimationFrame(pop);
  huntCount(); huntUI.classList.remove("bump"); void huntUI.offsetWidth; huntUI.classList.add("bump");
  if (huntFound.length === goldens.length) setTimeout(() => { huntDone.hidden = false; requestAnimationFrame(() => huntDone.classList.add("show")); }, 700);
}
huntDone.querySelector(".hd-stay").addEventListener("click", () => { huntDone.classList.remove("show"); setTimeout(() => (huntDone.hidden = true), 400); });
huntDone.querySelector(".hd-again").addEventListener("click", () => {
  huntFound = []; try { localStorage.removeItem(HUNT_KEY); } catch (e) {}
  goldens.forEach((g) => { g.visible = true; g.scale.setScalar(1); });
  huntCount(); huntDone.classList.remove("show"); setTimeout(() => (huntDone.hidden = true), 400);
});
renderer.domElement.addEventListener("pointermove", (e) => { if (!hovered && pickGolden(e)) renderer.domElement.classList.add("hot"); });
renderer.domElement.addEventListener("click", (e) => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const g = pickGolden(e);
  if (g) { e.stopImmediatePropagation(); findGolden(g, e.clientX, e.clientY); }
}, true);

// ---------- The Forbidden Fruit falls, and carries you to Earth ----------
const earth = document.getElementById("earth"), flash = document.getElementById("flash");
let falling = null, busy = false, camPush = 0, camStart = null;
const animate = (ms, step) => new Promise((done) => {
  const t0 = performance.now();
  const tick = (now) => { const p = Math.min(1, (now - t0) / ms); step(p); p < 1 ? requestAnimationFrame(tick) : done(); };
  requestAnimationFrame(tick);
});
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
async function pluck() {
  if (busy) return; busy = true;
  controls.enabled = false; idle = false;
  camStart = camera.position.clone();
  goldenApple.label.style.visibility = "hidden";
  falling = { v: 0, y: goldenApple.g.position.y, ground: height(goldenApple.g.position.x, goldenApple.g.position.z) + goldenApple.r * 0.8, bounces: 0 };
  await new Promise((r) => setTimeout(r, 1300));
  await animate(1300, (p) => { camPush = ease(p); flash.style.opacity = Math.max(0, (p - 0.4) / 0.6); });
  window.location.href = new URL("../earth.html", import.meta.url).href; // on to Earth
}
document.getElementById("return").addEventListener("click", async () => {
  if (busy) return; busy = true;
  const start = window.scrollY;
  falling = null; camPush = 0;
  if (camStart) camera.position.copy(camStart);
  controls.enabled = true; idle = true;
  goldenApple.g.position.copy(goldenApple.base); goldenApple.g.rotation.set(0, 0, 0);
  goldenApple.label.style.visibility = "";
  await animate(1400, (p) => window.scrollTo(0, start * (1 - ease(p))));
  earth.classList.remove("shown");
  busy = false;
});

// ---------- Moving around: drag to orbit, scroll / pinch to zoom ----------
controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(TARGET);
controls.enableDamping = true; controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.rotateSpeed = 0.55; controls.zoomSpeed = 0.7;
controls.minDistance = camDist * REST * 0.98; controls.maxDistance = camDist * REST * 1.06;
controls.minAzimuthAngle = -0.35; controls.maxAzimuthAngle = 0.35; // about 20° either way
controls.minPolarAngle = 1.27; controls.maxPolarAngle = 1.4; // only a little up and down
controls.autoRotate = false;
let idle = true;
controls.enabled = false; // switched on after the opening glide
let idleTimer;
controls.addEventListener("start", () => { idle = false; clearTimeout(idleTimer); document.getElementById("hint")?.classList.add("hide"); });
controls.addEventListener("end", () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => (idle = true), 8000); });

// ---------- Resize ----------
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  fitCamera();
  if (earth.classList.contains("shown")) window.scrollTo(0, earth.offsetTop);
});

// ---------- Animation loop ----------
const clock = new THREE.Clock(), tmp = new THREE.Vector3();
let intro = 1; // no automatic fly-in: the view starts where it rests
camera.position.set(0, TARGET.y + 1.2, camDist * REST); camera.lookAt(TARGET);
const titleEl = document.querySelector(".title");
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  intro = Math.min(1, intro + dt / 3);
  if (camPush && camStart) {            // diving toward the fallen fruit
    const ap = goldenApple.g.position;
    const end = ap.clone().add(camStart.clone().sub(ap).setY(0).normalize().multiplyScalar(4)).add(V(0, 1.2, 0));
    camera.position.lerpVectors(camStart, end, camPush);
    camera.lookAt(controls.target.clone().lerp(ap, camPush));
  } else if (intro < 1) {               // opening glide
    const d = camDist * REST * (1.3 - 0.3 * ease(intro));
    camera.position.set(0, TARGET.y + 1.2 + (1 - ease(intro)) * 6, d);
    camera.lookAt(TARGET);
  } else {
    if (!controls.enabled && !busy) controls.enabled = true;
    // (no automatic drifting: the view only moves when the visitor moves it)
    controls.update(dt);
    // fade the title away when you zoom in close, so it never covers the tree
    const dist = camera.position.distanceTo(controls.target);
    if (titleEl) titleEl.style.opacity = 1;
  }

  rippleTex.offset.y -= dt * 0.06;
  for (const c of clouds) { c.position.x += dt * 1.2; if (c.position.x > 220) c.position.x = -220; }
  for (const f of animals) f(t);
  motes(t);
  const pp = pollen.geometry.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    let y = pp.getY(i) + dt * 0.25; if (y > 14) y = 0;
    pp.setY(i, y); pp.setX(i, pp.getX(i) + Math.sin(t + i) * dt * 0.1);
  }
  pp.needsUpdate = true;

  for (const a of apples) {
    a.hover += ((a === hovered ? 1 : 0) - a.hover) * Math.min(1, dt * 10);
    if (a.golden && falling) {
      falling.v -= 22 * dt; falling.y += falling.v * dt;
      if (falling.y < falling.ground) { falling.y = falling.ground; falling.v = falling.bounces++ < 2 ? -falling.v * 0.35 : 0; }
      a.g.position.y = falling.y; a.g.rotation.z += dt * 2;
    } else {
      a.g.rotation.z = Math.sin(t * 1.2 + a.phase) * 0.08;
      a.g.scale.setScalar(a.r * (1 + a.hover * 0.25));
    }
    a.material.emissiveIntensity = a.golden ? 0.4 + 0.25 * Math.sin(t * 2.5) + a.hover * 0.4 : a.hover * 0.6;
    if (!a.golden) a.material.emissive.set(a.hover > 0.01 ? "#ff6040" : "#000000");
    // label under each apple
    a.g.getWorldPosition(tmp);
    const facing = tmp.clone().sub(V(0, 0, -4)).setY(0).normalize().dot(camera.position.clone().sub(tmp).setY(0).normalize());
    if (a.label.style.visibility !== "hidden" || !a.golden) a.label.style.opacity = Math.max(0, Math.min(1, (facing + 0.15) * 3));
    a.label.style.pointerEvents = facing > 0 ? "auto" : "none";
    tmp.y -= a.r * 1.15; tmp.project(camera);
    a.label.style.left = (tmp.x * 0.5 + 0.5) * window.innerWidth + "px";
    a.label.style.top = (-tmp.y * 0.5 + 0.5) * window.innerHeight + "px";
    a.label.classList.toggle("hover", a === hovered);
  }

  renderer.render(scene, camera);
  if (!window.__gardenReady) { window.__gardenReady = true; document.getElementById("loading").classList.add("done"); }
  requestAnimationFrame(frame);
}
window.scrollTo(0, 0);
frame();
