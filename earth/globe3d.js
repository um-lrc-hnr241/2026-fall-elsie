// A 3D globe for the Earth page, in the site's stone and forest greens.
// Drag to spin it; it turns slowly by itself when left alone.
// Coastlines come from the public world-atlas dataset (Natural Earth, 1:110m).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const box = document.getElementById("globe3d");
const LAND_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json";
const COLORS = { ocean: "#E3EADF", oceanDeep: "#D3DED0", land: "#3E6B4C", coast: "#2F4A3A", grid: "rgba(47,74,58,0.13)" };

// ---------- texture: an equirectangular map drawn on a canvas ----------
const W = 4096, H = 2048;
const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
const ctx = canvas.getContext("2d");
const X = (lon) => ((lon + 180) / 360) * W, Y = (lat) => ((90 - lat) / 180) * H;
function drawBase() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.oceanDeep); g.addColorStop(0.5, COLORS.ocean); g.addColorStop(1, COLORS.oceanDeep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 2.5;
  for (let lat = -60; lat <= 60; lat += 20) { ctx.beginPath(); ctx.moveTo(0, Y(lat)); ctx.lineTo(W, Y(lat)); ctx.stroke(); }
  for (let lon = -180; lon < 180; lon += 30) { ctx.beginPath(); ctx.moveTo(X(lon), 0); ctx.lineTo(X(lon), H); ctx.stroke(); }
}
// a tiny TopoJSON reader (enough for world-atlas)
function topoRings(topo, objName) {
  const tf = topo.transform;
  const arc = (i) => {
    const a = topo.arcs[i < 0 ? ~i : i];
    let x = 0, y = 0;
    const pts = tf ? a.map(([dx, dy]) => [(x += dx) * tf.scale[0] + tf.translate[0], (y += dy) * tf.scale[1] + tf.translate[1]]) : a.map((p) => [p[0], p[1]]);
    return i < 0 ? pts.reverse() : pts;
  };
  const ring = (ids) => ids.reduce((out, id, k) => out.concat(k ? arc(id).slice(1) : arc(id)), []);
  const polys = [];
  const walk = (g) => {
    if (g.type === "GeometryCollection") g.geometries.forEach(walk);
    else if (g.type === "Polygon") polys.push(g.arcs.map(ring));
    else if (g.type === "MultiPolygon") g.arcs.forEach((p) => polys.push(p.map(ring)));
  };
  walk(topo.objects[objName]);
  return polys;
}
function drawLand(polys) {
  const path = new Path2D();
  for (const rings of polys) for (const r of rings) {
    // unwrap longitudes so a ring never jumps across the map
    const pts = [[r[0][0], r[0][1]]];
    for (let i = 1; i < r.length; i++) {
      let lon = r[i][0]; const prev = pts[i - 1][0];
      while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360;
      pts.push([lon, r[i][1]]);
    }
    const span = pts[pts.length - 1][0] - pts[0][0];
    for (const off of [-360, 0, 360]) {
      path.moveTo(X(pts[0][0] + off), Y(pts[0][1]));
      for (const [lon, lat] of pts) path.lineTo(X(lon + off), Y(lat));
      if (Math.abs(span) > 180) { // a ring that circles a pole (Antarctica): close it along the pole
        const poleY = pts[0][1] < 0 ? H : 0;
        path.lineTo(X(pts[pts.length - 1][0] + off), poleY); path.lineTo(X(pts[0][0] + off), poleY);
      }
      path.closePath();
    }
  }
  ctx.fillStyle = COLORS.land; ctx.fill(path, "evenodd");
  ctx.strokeStyle = COLORS.coast; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke(path);
}
drawBase();
const texture = new THREE.CanvasTexture(canvas);
texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
fetch(LAND_URL).then((r) => r.json()).then((topo) => { drawLand(topoRings(topo, "land")); texture.needsUpdate = true; box.classList.add("land-ready"); })
  .catch(() => box.classList.add("land-missing"));
window.__drawLandForTest = (topo) => { drawLand(topoRings(topo, "land")); texture.needsUpdate = true; };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
box.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0.9, 7.4);

const globe = new THREE.Mesh(new THREE.SphereGeometry(1.75, 128, 96), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0 }));
globe.rotation.y = -Math.PI / 2 - 0.35; // start with the Atlantic, Europe and Africa facing us
globe.rotation.x = 0.12;
scene.add(globe);

// a soft sage halo around the edge
const halo = new THREE.Mesh(new THREE.SphereGeometry(1.75 * 1.06, 64, 48), new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, depthWrite: false,
  uniforms: { color: { value: new THREE.Color("#9fb79a") } },
  vertexShader: "varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }",
  fragmentShader: "uniform vec3 color; varying vec3 vN; varying vec3 vP; void main(){ float f = pow(clamp(dot(normalize(-vP), -vN) + 0.05, 0.0, 1.0), 3.0); gl_FragColor = vec4(color, f * 0.55); }",
}));
scene.add(halo);
scene.add(new THREE.HemisphereLight("#ffffff", "#c9d3c2", 1.6));
const sun = new THREE.DirectionalLight("#fffaf0", 1.4); sun.position.set(-4, 3, 5); scene.add(sun);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.6; controls.minPolarAngle = 0.55; controls.maxPolarAngle = Math.PI - 0.55;
renderer.domElement.style.touchAction = "pan-y"; // on phones, up/down swipes still scroll the page
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let idleSince = performance.now();
controls.addEventListener("start", () => { box.classList.add("grabbing"); idleSince = Infinity; });
controls.addEventListener("end", () => { box.classList.remove("grabbing"); idleSince = performance.now(); });

function fit() {
  const s = box.clientWidth;
  renderer.setSize(s, s, false); camera.aspect = 1; camera.updateProjectionMatrix();
}
new ResizeObserver(fit).observe(box); fit();

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!reduce && now - idleSince > 1500) globe.rotation.y += dt * 0.08; // a slow turn when no one is holding it
  controls.update();
  renderer.render(scene, camera);
});
box.classList.add("ready");
window.__globeReady = true;
