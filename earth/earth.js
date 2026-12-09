// =============================================================
//  Earth: a realistic 3D globe in space. Drag to spin it.
//  Coastlines come from the public world-atlas dataset (Natural Earth);
//  if they can't load, painted continents are used instead.
// =============================================================
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";


// ---------- Setup ----------
const holder = document.getElementById("globe");
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(holder.clientWidth, holder.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
holder.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, holder.clientWidth / holder.clientHeight, 0.1, 100);
function fit() {
  const aspect = holder.clientWidth / holder.clientHeight;
  camera.aspect = aspect; camera.updateProjectionMatrix();
  const d = 10.5 * Math.max(1, 0.8 / aspect); // farther back on narrow screens so the whole globe fits
  camera.position.sub(controls.target).setLength(d).add(controls.target);
}
camera.position.set(0, 1.2, 9.4);

scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x5a7a4a, 1.2));
const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
sun.position.set(-5, 4, 6);
scene.add(sun);

// ---------- The planet (drawn in code: oceans, continents, ice) ----------
function earthTexture() {
  const W = 1024, H = 512, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W, H);
  // smooth 3D noise, so the map wraps around the sphere without seams
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), u), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
             L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
  };
  const fbm = (x, y, z) => { let s = 0, a = 0.5, f = 1.6; for (let i = 0; i < 5; i++) { s += a * noise(x * f + 9, y * f + 3, z * f + 5); a *= 0.5; f *= 2; } return s; };
  for (let j = 0; j < H; j++) {
    const lat = (0.5 - j / H) * Math.PI;
    for (let i = 0; i < W; i++) {
      const lon = (i / W) * Math.PI * 2;
      const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
      const n = fbm(x, y, z), k = (j * W + i) * 4;
      let col;
      if (Math.abs(lat) > 1.3 - n * 0.15) col = [242, 248, 252];                  // ice caps
      else if (n > 0.52) {                                                        // land
        const t = Math.min(1, (n - 0.52) / 0.2), dry = Math.abs(lat) < 0.45 ? 0.35 : 0;
        col = [70 + t * 60 + dry * 120, 150 - t * 20 + dry * 20, 60 + t * 10];
      } else if (n > 0.49) col = [110, 200, 210];                                 // shallow water
      else { const t = n / 0.49; col = [30 + t * 30, 90 + t * 70, 170 + t * 40]; } // ocean
      img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// real coastlines, coloured by climate (ice near the poles, forest, grassland, desert)
const LAND_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json";
function topoPolys(topo) {
  const tf = topo.transform, arc = (i) => {
    const a = topo.arcs[i < 0 ? ~i : i]; let x = 0, y = 0;
    const pts = tf ? a.map(([dx, dy]) => [(x += dx) * tf.scale[0] + tf.translate[0], (y += dy) * tf.scale[1] + tf.translate[1]]) : a.map((p) => [p[0], p[1]]);
    return i < 0 ? pts.reverse() : pts;
  };
  const ring = (ids) => ids.reduce((o, id, k) => o.concat(k ? arc(id).slice(1) : arc(id)), []), out = [];
  const walk = (g) => g.type === "GeometryCollection" ? g.geometries.forEach(walk) : g.type === "Polygon" ? out.push(g.arcs.map(ring)) : g.type === "MultiPolygon" ? g.arcs.forEach((p) => out.push(p.map(ring))) : 0;
  walk(topo.objects.land); return out;
}
async function realEarthTexture(topo) {
  const W = 1536, H = 768, X = (lon) => ((lon + 180) / 360) * W, Y = (lat) => ((90 - lat) / 180) * H;
  // 1. a land mask
  const m = document.createElement("canvas"); m.width = W; m.height = H;
  const mg = m.getContext("2d"), path = new Path2D();
  for (const rings of topoPolys(topo)) for (const r of rings) {
    const pts = [[r[0][0], r[0][1]]];
    for (let i = 1; i < r.length; i++) { let lon = r[i][0]; const pv = pts[i - 1][0]; while (lon - pv > 180) lon -= 360; while (lon - pv < -180) lon += 360; pts.push([lon, r[i][1]]); }
    const span = pts[pts.length - 1][0] - pts[0][0];
    for (const off of [-360, 0, 360]) {
      path.moveTo(X(pts[0][0] + off), Y(pts[0][1]));
      for (const [lon, lat] of pts) path.lineTo(X(lon + off), Y(lat));
      if (Math.abs(span) > 180) { const py = pts[0][1] < 0 ? H : 0; path.lineTo(X(pts[pts.length - 1][0] + off), py); path.lineTo(X(pts[0][0] + off), py); }
      path.closePath();
    }
  }
  mg.fillStyle = "#fff"; mg.fill(path, "evenodd");
  const mask = mg.getImageData(0, 0, W, H).data;
  // shallow-water halo along the coasts
  mg.clearRect(0, 0, W, H); mg.filter = "blur(8px)"; mg.fillStyle = "#fff"; mg.fill(path, "evenodd"); mg.filter = "none";
  const near = mg.getImageData(0, 0, W, H).data;
  // 2. colour every pixel
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W, H);
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const X0 = Math.floor(x), Y0 = Math.floor(y), fx = x - X0, fy = y - Y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(X0, Y0), b = hash(X0 + 1, Y0), cc = hash(X0, Y0 + 1), d = hash(X0 + 1, Y0 + 1); return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v; };
  const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.2;
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const ICE = [236, 243, 248], TUNDRA = [128, 136, 104], FOREST = [52, 98, 50], GRASS = [104, 136, 66], DESERT = [196, 168, 114], JUNGLE = [38, 92, 44];
  for (let j = 0; j < H; j++) {
    if (j % 24 === 0) await new Promise((r) => setTimeout(r, 0)); // paint in small pieces so the page never freezes
    const lat = 90 - (j / H) * 180, a = Math.abs(lat);
    for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 4, n = fbm(i / 60, j / 60);
      let col;
      if (mask[k] > 127) {
        const a = Math.abs(lat) + (fbm(i / 25 + 40, j / 25) - 0.5) * 16; // wobble the climate bands so they blend
        if (a > 66 + n * 8 || (lat < -58)) col = ICE;
        else if (a > 55) col = mix(TUNDRA, FOREST, n);
        else if (a > 38) col = mix(FOREST, GRASS, n * 0.8);
        else if (a > 15) col = mix(GRASS, DESERT, Math.min(1, Math.max(0, (n - 0.35) * 2.2)));
        else col = mix(JUNGLE, GRASS, n * 0.6);
        const v = 0.88 + n * 0.24; col = [col[0] * v, col[1] * v, col[2] * v];
      } else {
        const t = near[k] / 255, deep = [16, 52, 112], mid = [26, 86, 150], shallow = [58, 150, 178];
        col = mix(mix(deep, mid, n * 0.6), shallow, Math.min(1, t * 1.3));
        if (a > 70) col = mix(col, ICE, Math.min(1, (a - 70) / 8));
      }
      img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const R = 2.3;
const world = new THREE.Group();
scene.add(world);
const planetMat = new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.85 });
const planet = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), planetMat);
planet.rotation.y = -Math.PI / 2 - 0.3; // the Atlantic, Europe and Africa facing us at first
world.add(planet);
const useLand = async (topo) => { const tex = await realEarthTexture(topo), old = planetMat.map; planetMat.map = tex; planetMat.needsUpdate = true; old.dispose(); };
fetch(LAND_URL).then((r) => r.json()).then(useLand).catch(() => {}); // keep the painted continents if this fails
window.__useLandForTest = useLand;
// soft clouds and a glowing atmosphere
const cloudTex = (() => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 1024, y = 60 + Math.random() * 390, r = 10 + Math.random() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, Math.PI * 2); g.fill();
  }
  return new THREE.CanvasTexture(c);
})();
const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.015, 64, 48), new THREE.MeshStandardMaterial({ map: cloudTex, transparent: true, depthWrite: false }));
world.add(clouds);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 64, 48), new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: "varying vec3 n; void main(){ float k = pow(0.72 - dot(n, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.55,0.85,1.0,1.0) * k * 1.6; }",
})));

// ---------- Stars ----------
{
  const n = 700, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20); pos.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.85 })));
}

// ---------- Controls: drag to spin, no zoom ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.55, 0); // look slightly above the globe, so it sits below the title
controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false;
controls.rotateSpeed = 0.5;
controls.minPolarAngle = 1.05; controls.maxPolarAngle = 2.0;
controls.autoRotate = true; controls.autoRotateSpeed = 0.6;
let idleTimer;
controls.addEventListener("start", () => { controls.autoRotate = false; clearTimeout(idleTimer); document.getElementById("hint").classList.add("hide"); });
controls.addEventListener("end", () => { idleTimer = setTimeout(() => (controls.autoRotate = true), 6000); });

// ---------- Two twinkling stars that turn with the planet ----------
// lat/lon in degrees. "team" opens the Team Elsie card; "href" goes to a page.
const PINS = [
  { label: "Team Elsie", lat: 39, lon: -98, href: "classroom.html", campus: true },
  { label: "Dig deeper", lat: -12, lon: -58, href: "dig.html" },
  { label: "Gallery", lat: 49, lon: 10, href: "gallery.html", gallery: true },
  { label: "Library", lat: 36, lon: 100, href: "library.html", library: true },
];
// a little Central Campus Classroom Building: limestone, a glass corner tower, copper-framed glass bays
function campusBuilding() {
  const b = new THREE.Group();
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const stone = M("#eee6d6", { emissive: "#9a907e", emissiveIntensity: 0.75 }), beige = M("#c9b79a", { emissive: "#3a3226", emissiveIntensity: 0.4 });
  const glass = M("#8fb6cc", { roughness: 0.1, metalness: 0.5, emissive: "#bfe0f2", emissiveIntensity: 0.45 });
  const copper = M("#9a5a36", { metalness: 0.3, emissive: "#3a1d0c", emissiveIntensity: 0.4 }), roofM = M("#8c8a85");
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); b.add(o); return o; };
  box(0.44, 0.012, 0.3, 0, 0.006, 0, M("#cfc8bb"));                    // plaza
  box(0.42, 0.07, 0.28, 0, -0.03, 0, M("#bfb6a6"));                    // a base under the plaza, so it meets the curved ground with no gap
  box(0.34, 0.16, 0.22, 0.03, 0.09, 0, stone);                          // limestone block
  box(0.34, 0.006, 0.22, 0.03, 0.173, 0, roofM);                        // roof
  box(0.2, 0.05, 0.13, 0.05, 0.2, -0.02, beige);                        // rooftop penthouse
  box(0.1, 0.19, 0.12, -0.17, 0.105, 0.03, glass);                      // glass corner tower
  box(0.12, 0.012, 0.14, -0.17, 0.205, 0.03, beige);                    // its overhanging cap
  box(0.025, 0.16, 0.12, -0.115, 0.09, 0.03, copper);                   // copper panel between tower and stone
  box(0.022, 0.13, 0.003, -0.05, 0.08, 0.111, glass);                   // tall slit window
  for (let i = 0; i < 4; i++) box(0.04, 0.13, 0.004, 0.05 + i * 0.052, 0.085, 0.112, glass);   // tall glass bays
  for (let i = 0; i < 5; i++) box(0.008, 0.14, 0.012, 0.024 + i * 0.052, 0.085, 0.114, copper); // copper fins between them
  box(0.24, 0.01, 0.014, 0.128, 0.158, 0.114, beige);                   // frame across the top
  return b;
}
// a little domed library: steps, a ring of columns, a drum with arched windows and a green copper dome
function libraryBuilding() {
  const b = new THREE.Group();
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const brick = M("#a8553a", { emissive: "#3a1a10", emissiveIntensity: 0.5 }), stone = M("#efe6d4", { emissive: "#7a7060", emissiveIntensity: 0.6 });
  const dome = M("#5f9e86", { metalness: 0.3, roughness: 0.45, emissive: "#1d3a30", emissiveIntensity: 0.5 }), glass = M("#ffe1a0", { emissive: "#ffcf70", emissiveIntensity: 0.8 });
  const cyl = (r, h, y, m, seg = 32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.y = y; b.add(o); return o; };
  cyl(0.19, 0.02, 0.01, stone); cyl(0.17, 0.02, 0.03, stone);                 // round steps
  cyl(0.15, 0.012, 0.046, stone);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.1, 8), stone); c.position.set(Math.cos(a) * 0.135, 0.1, Math.sin(a) * 0.135); b.add(c); }
  cyl(0.112, 0.1, 0.1, brick);                                                   // the reading room behind the columns
  cyl(0.15, 0.014, 0.157, stone);                                                // the cornice
  cyl(0.11, 0.05, 0.188, brick);                                                 // the drum
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, w = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.03, 0.004), glass);
    w.position.set(Math.cos(a) * 0.111, 0.188, Math.sin(a) * 0.111); w.lookAt(Math.cos(a), 0.188, Math.sin(a)); b.add(w); }
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dome); d.position.y = 0.213; b.add(d);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.03, 12), stone); lantern.position.y = 0.335; b.add(lantern);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), M("#d9a640", { metalness: 0.7, roughness: 0.3 })); tip.position.y = 0.358; b.add(tip);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.06), M("#3a2c1c")); door.position.set(0, 0.08, 0.1125); b.add(door);
  return b;
}
// a little classical art gallery (steps, columns, a pediment roof), about the size of a country
function galleryBuilding() {
  const b = new THREE.Group(), marble = new THREE.MeshStandardMaterial({ color: "#f3eee2", roughness: 0.55, emissive: "#5c584e", emissiveIntensity: 0.55 }), shade = new THREE.MeshStandardMaterial({ color: "#d8cfbb", roughness: 0.6, emissive: "#3d3a33", emissiveIntensity: 0.4 });
  const box = (w, h, d, y, z = 0, m = marble) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(0, y, z); b.add(o); return o; };
  box(0.34, 0.02, 0.26, 0.01); box(0.31, 0.02, 0.23, 0.03); box(0.28, 0.02, 0.2, 0.05);   // three steps
  box(0.24, 0.13, 0.1, 0.125, -0.04, shade);                                               // the hall behind the columns
  const colGeo = new THREE.CylinderGeometry(0.009, 0.011, 0.12, 10);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(colGeo, marble); c.position.set(-0.11 + i * 0.044, 0.12, 0.065); b.add(c); }
  box(0.27, 0.025, 0.2, 0.193);                                                             // the beam across the columns
  const tri = new THREE.Shape(); tri.moveTo(-0.14, 0); tri.lineTo(0.14, 0); tri.lineTo(0, 0.065); tri.lineTo(-0.14, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), marble);
  roof.position.set(0, 0.205, -0.1); b.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.07), new THREE.MeshStandardMaterial({ color: "#3a2c1c", roughness: 0.8 }));
  door.position.set(0, 0.095, 0.011); b.add(door);
  const gold = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.005), new THREE.MeshStandardMaterial({ color: "#d9a640", metalness: 0.7, roughness: 0.3 }));
  gold.position.set(0, 0.228, 0.101); b.add(gold);                                          // a gilded name plate on the roof
  b.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return b;
}
const site = new URL("../", import.meta.url);
const pinLayer = document.getElementById("pins");
const pinHeadMat = new THREE.MeshStandardMaterial({ color: "#ffd66b", emissive: "#ffb400", emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.3 });
const pins = PINS.map((d) => {
  const phi = ((d.lon + 180) / 360) * Math.PI * 2, theta = ((90 - d.lat) / 180) * Math.PI; // matches the sphere's map
  const n = new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
  const g = new THREE.Group(); g.position.copy(n).multiplyScalar(R);
  // local frame: up = away from the planet, front (+z) = toward the equator
  const phi2 = ((d.lon + 180) / 360) * Math.PI * 2, theta2 = ((90 - (d.lat - 1)) / 180) * Math.PI;
  const s2 = new THREE.Vector3(-Math.cos(phi2) * Math.sin(theta2), Math.cos(theta2), Math.sin(phi2) * Math.sin(theta2));
  const south = s2.sub(n.clone().multiplyScalar(n.dot(s2))).normalize(), east = new THREE.Vector3().crossVectors(n, south);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, south));
  // an invisible anchor just above the surface; the twinkling star itself is drawn in the page
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), pinHeadMat); head.position.y = d.gallery || d.campus || d.library ? 0.62 : 0.06; head.visible = false; g.add(head);
  if (d.library) { const bld = libraryBuilding(); bld.scale.setScalar(1.9); bld.position.y = -0.045; /* sits flush, a touch sunk into the curve */ g.add(bld); g.userData.building = bld; }
  if (d.campus) { const bld = campusBuilding(); bld.scale.setScalar(1.9); bld.position.y = -0.008; bld.rotation.y = 0.55; /* turned a little and raised so the curve of the globe doesn’t swallow its ends */ g.add(bld); g.userData.building = bld; }
  if (d.gallery) { const bld = galleryBuilding(); bld.scale.setScalar(1.9); bld.position.y = -0.045; /* sits flush, a touch sunk into the curve */ g.add(bld); bld.traverse((o) => { if (o.isMesh) o.userData.pin = true; }); g.userData.building = bld; }
  planet.add(g);
  const el = document.createElement(d.team ? "button" : "a");
  if (d.href && /^https?:/.test(d.href)) { el.target = "_blank"; el.rel = "noopener"; }
  el.className = "pin-label"; el.innerHTML = `<span class="star" aria-hidden="true"><i></i></span><span class="pin-text">${d.label}</span>`;
  if (d.team) { el.type = "button"; el.addEventListener("click", openTeam); } else el.href = new URL(d.href, site).href;
  // a sparkle when a star is clicked, with a beat before leaving so it can be heard
  el.addEventListener("click", (ev) => {
    if (window.sfx) window.sfx.play("star");
    if (!d.team && el.target !== "_blank" && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) { ev.preventDefault(); setTimeout(() => (location.href = el.href), 320); }
  });
  if (g.userData.building) g.userData.building.traverse((o) => { if (o.isMesh) o.userData.pin = el; });
  pinLayer.appendChild(el);
  head.userData.pin = el;
  return { g, head, el, n };
});
// the Team Elsie card
const card = document.getElementById("team-card");
function openTeam() {
  const people = window.PEOPLE || [];
  card.querySelector(".tc-list").innerHTML = people.map((p) => `<li><a href="${new URL(p.page, site).href}">${p.name}${p.role ? `<small>${p.role}</small>` : ""}</a></li>`).join("");
  card.hidden = false; requestAnimationFrame(() => card.classList.add("open"));
  controls.autoRotate = false;
}
function closeTeam() { card.classList.remove("open"); setTimeout(() => (card.hidden = true), 300); controls.autoRotate = true; }
card.querySelector(".tc-x").addEventListener("click", closeTeam);
card.addEventListener("click", (e) => { if (e.target === card) closeTeam(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !card.hidden) closeTeam(); });
// clicking the pin itself (not only its label)
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
const pinAt = (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects([planet, ...pins.map((p) => p.head), ...pins.filter((p) => p.g.userData.building).map((p) => p.g.userData.building)], true)[0];
  return hit && hit.object.userData.pin;
};
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointermove", (e) => renderer.domElement.classList.toggle("on-pin", !!pinAt(e)));
renderer.domElement.addEventListener("click", (e) => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const el = pinAt(e); if (el) el.click();
});
const tmpV = new THREE.Vector3(), camDir = new THREE.Vector3(), nW = new THREE.Vector3();
function placePins(t) {
  const w = holder.clientWidth, h = holder.clientHeight;
  camDir.copy(camera.position).normalize();
  for (const p of pins) {
    nW.copy(p.n).applyQuaternion(planet.getWorldQuaternion(new THREE.Quaternion()));
    const facing = nW.dot(camDir);
    p.head.getWorldPosition(tmpV); tmpV.project(camera);
    p.el.style.left = (tmpV.x * 0.5 + 0.5) * w + "px"; p.el.style.top = (-tmpV.y * 0.5 + 0.5) * h + "px";
    const o = Math.max(0, Math.min(1, (facing - 0.1) * 4));
    p.el.style.opacity = o; p.el.style.pointerEvents = o > 0.5 ? "auto" : "none";
  }
}

renderer.domElement.addEventListener("pointerdown", () => renderer.domElement.classList.add("grabbing"));
addEventListener("pointerup", () => renderer.domElement.classList.remove("grabbing"));

// ---------- Loop ----------
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  clouds.rotation.y += dt * 0.02;
  controls.update();
  placePins(clock.elapsedTime);
  renderer.render(scene, camera);
  if (!window.__earthReady) window.__earthReady = true;
  requestAnimationFrame(frame);
}
window.addEventListener("resize", () => { renderer.setSize(holder.clientWidth, holder.clientHeight); fit(); });
fit(); controls.update();
frame();
