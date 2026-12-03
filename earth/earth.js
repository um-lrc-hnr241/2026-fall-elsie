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
const R = 2.3;
const world = new THREE.Group();
scene.add(world);
world.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.85 })));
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
  clouds.rotation.y += dt * 0.02;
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
