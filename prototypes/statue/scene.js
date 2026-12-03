import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Настройки голов:
//   cut  — доля высоты модели снизу, которую убираем (постамент, плечи, шея);
//   yaw  — поворот, при котором лицо смотрит в камеру (радианы);
//   size — поправка масштаба для широких голов.
const MODELS = {
  antinous: { cut: 0.52, yaw: 0, label: 'Антиной' },
  niobid:   { cut: 0.36, yaw: 0, label: 'Ниобида' },
  david:    { cut: 0.22, yaw: 0, label: 'Давид' },
  hypnos:   { cut: 0.38, yaw: 0, label: 'Гипнос', size: 0.85 },
};

// Кадр на десктопе: голова крупным планом у правого края.
//   height  — высота головы относительно высоты экрана;
//   visible — какая доля ширины головы остаётся в кадре (остальное за правым краем).
//   yaw     — поворот головы от начала до конца прокрутки (лицо смотрит влево, к тексту).
const DESKTOP_FRAME = { height: 1.15, visible: 0.45, lift: 0.04, yaw: [-1.5, -0.6] };
const MOBILE_FRAME  = { height: 0.62, visible: 1.0,  lift: 0.12, yaw: [-1.25, 0.45] };

// Цвет и сила света по ходу прокрутки: рассвет → день → вечер → акцент
const LIGHT_STOPS = [
  { p: 0.00, color: '#a9bddf', intensity: 30, gap: 0.14 },
  { p: 0.30, color: '#f3d3a8', intensity: 36, gap: 0.26 },
  { p: 0.60, color: '#fff0d8', intensity: 40, gap: 0.44 },
  { p: 0.85, color: '#ec9a66', intensity: 38, gap: 0.32 },
  { p: 1.00, color: '#b01c2c', intensity: 40, gap: 0.20 },
];

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage');
const statusEl = document.getElementById('status');

// --- Рендерер, сцена, камера ---
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const PAPER = new THREE.Color('#ebe7df');
scene.background = PAPER.clone().multiplyScalar(0.62);

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
camera.position.set(0, 0.02, 3.4);
camera.lookAt(0, 0, 0);

// Стена позади головы — на ней видно «окно»
const wall = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 8),
  new THREE.MeshStandardMaterial({ color: '#d8d1c4', roughness: 1, metalness: 0 })
);
wall.position.set(0, 0, -1.7);
wall.receiveShadow = true;
scene.add(wall);

const hemi = new THREE.HemisphereLight('#d9dde4', '#3a332b', 0.55);
scene.add(hemi);
const fill = new THREE.DirectionalLight('#ffffff', 0.18);
fill.position.set(2, 0.5, 2);
scene.add(fill);

// --- «Окно со шторой»: текстура-маска для прожектора ---
const gobo = document.createElement('canvas');
gobo.width = gobo.height = 512;
const g = gobo.getContext('2d');
const goboTex = new THREE.CanvasTexture(gobo);
goboTex.colorSpace = THREE.SRGBColorSpace;

function drawGobo(gap, shift, time) {
  const W = gobo.width, H = gobo.height;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);

  // Свет сквозь ткань шторы: слабый, со складками
  for (let x = 0; x < W; x += 2) {
    const fold = 0.5 + 0.5 * Math.sin(x * 0.075 + time * 0.25) * Math.sin(x * 0.019 + 1.3);
    const v = Math.round(10 + fold * 16);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, 0, 2, H);
  }

  // Щель между шторами: яркая полоса с мягкими краями
  const cx = W * (0.5 + shift);
  const half = (W * gap) / 2;
  const soft = W * 0.05;
  const grad = g.createLinearGradient(cx - half - soft, 0, cx + half + soft, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(soft / (2 * (half + soft)), 'rgba(255,255,255,1)');
  grad.addColorStop(1 - soft / (2 * (half + soft)), 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(cx - half - soft, 0, 2 * (half + soft), H);

  // Переплёт окна: тонкая тёмная горизонталь и вертикаль
  g.fillStyle = 'rgba(0,0,0,0.85)';
  g.fillRect(0, H * 0.42, W, H * 0.022);
  g.fillRect(cx - W * 0.005 + W * gap * 0.22, 0, W * 0.01, H);

  // Виньетка, чтобы край луча был круглым и мягким
  const vg = g.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.52);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);

  goboTex.needsUpdate = true;
}

const spot = new THREE.SpotLight('#ffffff', 30, 0, 0.5, 0.35, 1.2);
spot.map = goboTex;
spot.castShadow = true;
spot.shadow.mapSize.set(2048, 2048);
spot.shadow.bias = -0.0004;
spot.shadow.normalBias = 0.015;
spot.shadow.camera.near = 0.5;
spot.shadow.camera.far = 10;
scene.add(spot, spot.target);

// --- Голова ---
const headPivot = new THREE.Group();
scene.add(headPivot);
const headMat = new THREE.MeshStandardMaterial({ color: '#efeae1', roughness: 0.58, metalness: 0 });

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let current = null;
const cache = {};

async function loadModel(name) {
  if (cache[name]) return cache[name];
  const gltf = await loader.loadAsync(`models/${name}.glb`);
  gltf.scene.updateMatrixWorld(true);
  let src = null;
  gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });

  // Квантованные позиции → float в мировых координатах модели
  const pa = src.geometry.attributes.position;
  const pos = new Float32Array(pa.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i).applyMatrix4(src.matrixWorld);
    pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
  }
  const cfg = MODELS[name];
  const index = src.geometry.index.array;
  const keep = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2];
    if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]) > cfg.cut) keep.push(a, b, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(keep);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const h = bb.max.y - Math.max(bb.min.y, cfg.cut);
  const cy = (bb.max.y + Math.max(bb.min.y, cfg.cut)) / 2;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -cy, -(bb.min.z + bb.max.z) / 2);
  // голова приводится к высоте 1, кадр задаётся в layoutHead()
  const k = (cfg.size || 1) / h;
  geo.scale(k, k, k);
  geo.computeBoundingBox();

  const mesh = new THREE.Mesh(geo, headMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  cache[name] = { mesh, faces: keep.length / 3 };
  return cache[name];
}

async function show(name) {
  statusEl.textContent = 'Загрузка модели…';
  document.querySelectorAll('#panel button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.model === name)));
  const { mesh, faces } = await loadModel(name);
  if (current) headPivot.remove(current);
  current = mesh;
  current.rotation.y = MODELS[name].yaw;
  headPivot.add(current);
  layoutHead();
  statusEl.textContent = `${MODELS[name].label} · ${Math.round(faces / 1000)} тыс. треугольников`;
  history.replaceState(null, '', `#${name}`);
}

document.querySelectorAll('#panel button').forEach((b) => b.addEventListener('click', () => show(b.dataset.model)));

// --- Прокрутка ---
let target = 0, progress = 0;
function readScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  target = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
addEventListener('scroll', readScroll, { passive: true });

function lightAt(p) {
  let i = 0;
  while (i < LIGHT_STOPS.length - 2 && p > LIGHT_STOPS[i + 1].p) i++;
  const a = LIGHT_STOPS[i], b = LIGHT_STOPS[i + 1];
  const k = THREE.MathUtils.smoothstep(p, a.p, b.p);
  return {
    color: new THREE.Color(a.color).lerp(new THREE.Color(b.color), k),
    intensity: THREE.MathUtils.lerp(a.intensity, b.intensity, k),
    gap: THREE.MathUtils.lerp(a.gap, b.gap, k),
  };
}

// --- Размер ---
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutHead();
}

// Размер и положение головы в кадре: считаем от видимой области на глубине головы
function layoutHead() {
  if (!current) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  const F = w > 760 ? DESKTOP_FRAME : MOBILE_FRAME;
  const dist = camera.position.z;
  const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  const viewW = viewH * camera.aspect;
  const s = (viewH * F.height);
  headPivot.scale.setScalar(s);
  const bb = current.geometry.boundingBox;
  const headW = (bb.max.x - bb.min.x) * s;
  // правый край кадра = левый край головы + visible * ширина головы
  const x = F.visible >= 1 ? 0 : viewW / 2 - F.visible * headW + headW / 2;
  headPivot.position.set(x, viewH * F.lift, 0);
  spot.shadow.camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// --- Цикл ---
const clock = new THREE.Clock();
function frame() {
  const t = clock.getElapsedTime();
  progress += (target - progress) * (reduceMotion ? 1 : 0.08);

  const L = lightAt(progress);
  spot.color.copy(L.color);
  spot.intensity = L.intensity;
  const hp = headPivot.position;
  spot.position.set(hp.x + THREE.MathUtils.lerp(-2.8, -1.6, progress), hp.y + THREE.MathUtils.lerp(1.6, 0.9, progress), 2.6);
  // ось луча — через центр головы, иначе щель «промахивается» мимо лица
  spot.target.position.set(hp.x, hp.y + 0.05, 0);
  drawGobo(L.gap, THREE.MathUtils.lerp(-0.07, 0.04, progress), reduceMotion ? 0 : t);

  // Поворот: от профиля к анфас и чуть дальше
  const idle = reduceMotion ? 0 : Math.sin(t * 0.35) * 0.025;
  const F = stage.clientWidth > 760 ? DESKTOP_FRAME : MOBILE_FRAME;
  headPivot.rotation.y = THREE.MathUtils.lerp(F.yaw[0], F.yaw[1], progress) + idle;
  headPivot.rotation.x = THREE.MathUtils.lerp(0.04, -0.03, progress);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// для отладки из консоли
window.__statue = { THREE, scene, spot, hemi, fill, wall, headMat, headPivot, camera, renderer, MODELS, LIGHT_STOPS, drawGobo };

const start = location.hash.slice(1);
show(MODELS[start] ? start : 'antinous').catch((e) => { statusEl.textContent = 'Ошибка загрузки: ' + e.message; });
readScroll();
frame();
