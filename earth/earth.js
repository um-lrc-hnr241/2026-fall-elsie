// =============================================================
//  Earth: a 3D globe with six picture squares, one per person.
//  Drag to spin it; click a picture to open that person's page.
// =============================================================
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const PEOPLE = window.PEOPLE;
const base = new URL("../", import.meta.url); // the site's root folder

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

scene.add(new THREE.HemisphereLight(0xcfeaff, 0x5a8a2a, 1.3));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.position.set(-5, 4, 6);
scene.add(sun);

// ---------- The planet, in the same soft, bright style as the garden ----------
// smooth 3D noise, so continents wrap around the sphere without seams
const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), u), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
           L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
};
const fbm = (x, y, z) => { let s2 = 0, a = 0.5, f = 1.4; for (let i = 0; i < 4; i++) { s2 += a * noise(x * f + 9, y * f + 3, z * f + 5); a *= 0.5; f *= 2; } return s2; };
const LAND = 0.5;
const isLand = (d) => fbm(d.x, d.y, d.z) > LAND + 0.025 && Math.abs(d.y) < 0.9;

function earthTexture() {
  const W = 1024, H = 512, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W, H);
  for (let j = 0; j < H; j++) {
    const lat = (0.5 - j / H) * Math.PI;
    for (let i = 0; i < W; i++) {
      const lon = (i / W) * Math.PI * 2;
      const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
      const n = fbm(x, y, z), k = (j * W + i) * 4;
      let col;
      if (Math.abs(lat) > 1.32 - n * 0.12) col = [250, 252, 255];                   // snowy poles
      else if (n > LAND + 0.02) {                                                     // meadow greens, lighter in patches
        const t = Math.min(1, (n - LAND) / 0.18), p = noise(x * 9, y * 9, z * 9);
        col = [70 + p * 40 - t * 15, 160 + p * 35 - t * 10, 60 + p * 20];
      } else if (n > LAND) col = [222, 210, 150];                                     // sandy shores
      else if (n > LAND - 0.035) col = [120, 205, 235];                               // bright shallows
      else col = [55, 150, 225];                                                      // ocean
      img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const R = 2.3;
const world = new THREE.Group();
scene.add(world);
world.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.75 })));

// soft, lumpy shapes (the same as the garden's trees and bushes)
const lumpy = (amt = 0.08) => {
  const g = new THREE.SphereGeometry(1, 24, 18), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + amt * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 - v.y * 2.1);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return g;
};
const BLOB = lumpy();
const mats = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o })); return mats.get(k); };
let seed = 31;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const choose = (a) => a[Math.floor(rnd() * a.length)];
const UP = new THREE.Vector3(0, 1, 0);
// stand something on the planet's surface at direction d
function plant(obj, d, lift = 0) {
  obj.position.copy(d).multiplyScalar(R + lift);
  obj.quaternion.setFromUnitVectors(UP, d);
  obj.rotateY(rnd() * Math.PI * 2);
  world.add(obj);
}
const LEAF = ["#4f9a2f", "#5fb53a", "#76c84a", "#3f8a2a", "#68b240"];
const FRUIT = ["#e0443a", "#f0a030", "#ffd23c"];
const BLOOM = ["#ff7aa8", "#ffd23c", "#ffffff", "#b07ae8", "#ff9a3c"];
const trunkGeo = new THREE.CylinderGeometry(0.018, 0.026, 0.13, 6).translate(0, 0.065, 0);
const fruitGeo = new THREE.SphereGeometry(0.012, 6, 5);
let trees = 0, bushes = 0, hills = 0;
for (let tries = 0; tries < 6000 && (trees < 170 || bushes < 120 || hills < 18); tries++) {
  const d = new THREE.Vector3().randomDirection();
  if (!isLand(d)) continue;
  const g = new THREE.Group();
  if (hills < 18 && rnd() < 0.08) {                                // soft rolling hills
    const r = 0.12 + rnd() * 0.12;
    const h = new THREE.Mesh(BLOB, mat(choose(["#5fae3a", "#4f9a2f", "#6ab846"])));
    h.position.y = -r * 0.35; h.scale.set(r * 1.4, r * 0.7, r * 1.2);
    g.add(h);
    plant(g, d); hills++;
  } else if (trees < 170 && rnd() < 0.6) {                          // rounded fruit trees
    g.add(new THREE.Mesh(trunkGeo, mat("#7a5636")));
    const cols = choose([LEAF, LEAF, ["#ff9ec4", "#ffb3d0"]]);
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(BLOB, mat(choose(cols)));
      b.position.set((rnd() - 0.5) * 0.05, 0.15 + rnd() * 0.04, (rnd() - 0.5) * 0.05); b.scale.setScalar(0.045 + rnd() * 0.02);
      g.add(b);
    }
    if (rnd() < 0.6) for (let k = 0; k < 4; k++) {
      const f = new THREE.Mesh(fruitGeo, mat(choose(FRUIT), { roughness: 0.4 }));
      const a = rnd() * Math.PI * 2; f.position.set(Math.cos(a) * 0.055, 0.14 + rnd() * 0.05, Math.sin(a) * 0.055); g.add(f);
    }
    g.scale.setScalar(0.7 + rnd() * 0.35);
    plant(g, d); trees++;
  } else if (bushes < 120) {                                         // flowering bushes
    const b = new THREE.Mesh(BLOB, mat(choose(LEAF))); b.scale.set(0.04, 0.03, 0.04); b.position.y = 0.012; g.add(b);
    const col = choose(BLOOM);
    for (let k = 0; k < 5; k++) {
      const f = new THREE.Mesh(fruitGeo, mat(col, { emissive: col, emissiveIntensity: 0.15 }));
      const a = rnd() * Math.PI * 2; f.position.set(Math.cos(a) * 0.03, 0.03 + rnd() * 0.012, Math.sin(a) * 0.03); g.add(f);
    }
    plant(g, d); bushes++;
  }
}

// puffy clouds drifting around the planet
const clouds = new THREE.Group();
world.add(clouds);
for (let i = 0; i < 11; i++) {
  const c = new THREE.Group();
  for (let k = 0; k < 5; k++) {
    const b = new THREE.Mesh(BLOB, mat("#ffffff", { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.3 }));
    b.position.set((k - 2) * 0.09 + (rnd() - 0.5) * 0.04, rnd() * 0.04, (rnd() - 0.5) * 0.06); b.scale.setScalar(0.06 + rnd() * 0.04);
    c.add(b);
  }
  const d = new THREE.Vector3().randomDirection(); d.y *= 0.7; d.normalize();
  c.position.copy(d).multiplyScalar(R * 1.13);
  c.quaternion.setFromUnitVectors(UP, d);
  clouds.add(c);
}
// a soft, bright halo
scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.1, 64, 48), new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: "varying vec3 n; void main(){ float k = pow(0.7 - dot(n, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(1.0,1.0,0.95,1.0) * k * 0.9; }",
})));

// ---------- Six picture squares around the globe ----------
function placeholderPortrait(i, name) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"), hues = [150, 200, 30, 330, 100, 260];
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, `hsl(${hues[i]}, 55%, 82%)`); gr.addColorStop(1, `hsl(${hues[i]}, 45%, 62%)`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath(); g.arc(128, 98, 46, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(128, 236, 86, 74, 0, Math.PI, 0); g.fill();
  g.fillStyle = "rgba(40,50,40,0.6)"; g.font = "bold 22px Georgia"; g.textAlign = "center";
  g.fillText("Photo", 128, 168);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const frameMat = new THREE.MeshStandardMaterial({ color: "#d9a640", metalness: 0.7, roughness: 0.3, emissive: "#5a3a00", emissiveIntensity: 0.3 });
const tiles = [], hits = [];
const labels = document.getElementById("labels");
// spread the six evenly around the globe, alternating a little above and below the equator
PEOPLE.forEach((p, i) => {
  const lon = (i / PEOPLE.length) * Math.PI * 2, lat = (i % 2 ? -1 : 1) * 0.32;
  const dir = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  const g = new THREE.Group();
  g.position.copy(dir).multiplyScalar(R * 1.16);
  g.lookAt(dir.clone().multiplyScalar(10));
  const S = 1.05;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(S + 0.14, S + 0.14, 0.06), frameMat);
  g.add(frame);
  const mat = new THREE.MeshBasicMaterial({ map: placeholderPortrait(i, p.name) });
  if (p.photo) new THREE.TextureLoader().load(new URL("earth/" + p.photo, base).href, (t) => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(S, S), mat);
  pic.position.z = 0.035;
  g.add(pic);
  // a little stalk joining it to the planet
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, R * 0.16, 8), frameMat);
  stalk.rotation.x = Math.PI / 2; stalk.position.z = -R * 0.08;
  g.add(stalk);
  world.add(g);
  const label = document.createElement("a");
  label.className = "tile-label"; label.textContent = p.name; label.href = new URL(p.page, base).href;
  labels.appendChild(label);
  const tile = { g, p, label, hover: 0, dir };
  frame.userData.tile = pic.userData.tile = tile;
  hits.push(frame, pic); tiles.push(tile);
  label.addEventListener("mouseenter", () => (hovered = tile));
  label.addEventListener("mouseleave", () => (hovered = null));
});

// ---------- Floating pollen, as in the garden ----------
const pollen = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const n = 90, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: 0xf2c040, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(pts);
  return pts;
})();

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

// ---------- Hover and click ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let hovered = null, downAt = null;
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const h = ray.intersectObjects([...hits, world.children[0]], false)[0];
  return h && h.object.userData.tile ? h.object.userData.tile : null;
}
renderer.domElement.addEventListener("pointermove", (e) => { hovered = pick(e); renderer.domElement.style.cursor = hovered ? "pointer" : "grab"; });
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("click", (e) => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const t = pick(e);
  if (t) window.location.href = t.label.href;
});

// ---------- Loop ----------
const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  clouds.rotation.y += dt * 0.03;
  const pp = pollen.geometry.attributes.position;
  for (let i = 0; i < pp.count; i++) { let y = pp.getY(i) + dt * 0.15; if (y > 5) y = -5; pp.setY(i, y); }
  pp.needsUpdate = true;
  controls.update();
  camDir.copy(camera.position).normalize();
  const w = holder.clientWidth, h = holder.clientHeight;
  for (const tile of tiles) {
    tile.hover += ((tile === hovered ? 1 : 0) - tile.hover) * Math.min(1, dt * 10);
    tile.g.scale.setScalar(1 + tile.hover * 0.18 + Math.sin(t * 1.5 + tile.dir.x * 3) * 0.015);
    // facing us? (pictures on the far side of the planet fade their labels out)
    tile.g.getWorldPosition(tmp);
    const facing = tmp.clone().normalize().dot(camDir);
    tile.label.style.opacity = Math.max(0, Math.min(1, (facing - 0.05) * 3));
    tile.label.style.pointerEvents = facing > 0.2 ? "auto" : "none";
    tile.label.classList.toggle("hover", tile === hovered);
    tmp.y -= 0.72; tmp.project(camera);
    tile.label.style.left = (tmp.x * 0.5 + 0.5) * w + "px";
    tile.label.style.top = (-tmp.y * 0.5 + 0.5) * h + "px";
  }
  renderer.render(scene, camera);
  if (!window.__earthReady) window.__earthReady = true;
  requestAnimationFrame(frame);
}
window.addEventListener("resize", () => { renderer.setSize(holder.clientWidth, holder.clientHeight); fit(); });
fit(); controls.update();
frame();
