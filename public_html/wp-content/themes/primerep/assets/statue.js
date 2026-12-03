// Гипсовая голова Давида в тёмной комнате. Свет — узкая щель на уровне глаз:
// луч стоит на месте, а голова поворачивается под ним по мере прокрутки.
// Цвет луча — «температура» блока: холод проблемы → тепло доверия → сургуч решения.
// Рисуем только когда что-то меняется.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const HEADS = {
  david: { cut: 0.0, size: 1, eye: 0.17 },          // eye — высота глаз над центром модели (доля высоты)
  'david-magnific': { cut: 0.0, size: 1, eye: 0.17 }, // тест Magnific для сравнения
};

// Кадр: height — высота головы от высоты экрана; visible — доля ширины головы в кадре
const FRAMES = {
  desktop: { height: 1.3, visible: 0.5, lift: -0.08 },
  compact: { height: 0.58, visible: 0.62, lift: 0.2 },
};

// Режиссура комнат. side: 1 — голова справа, -1 — слева, [a, b] — переезд за первую треть комнаты.
// yaw — поворот головы (отрицательный — смотрит влево, к тексту слева; положительный — вправо).
// color/intensity — температура луча; slit — высота щели (1 — обычная, 0 — закрыта).
const ROOMS = {
  hero:    { side: 1,       yaw: [-1.45, -1.1], color: ['#9cbcf5', '#c4d3ef'], intensity: [46, 48], slit: [1, 1] },
  what:    { side: [1, -1], yaw: [-1.1, 1.25],  color: ['#c4d3ef', '#efe4cf'], intensity: [48, 46], slit: [1, 1] },
  // каждый переезд — плавный, как после первого экрана: yaw[0] совпадает с концом предыдущей комнаты
  who:     { side: [-1, 1], yaw: [1.25, -0.9],  color: ['#f7d09a', '#ffc983'], intensity: [48, 50], slit: [1, 1] },
  process: { side: [1, -1], yaw: [-0.9, 0.85],  color: ['#ffd9a3', '#ffbf7a'], intensity: [50, 50], slit: [1, 1] },
  final:   { side: [-1, 1], yaw: [0.85, -0.6],  color: ['#f0a070', '#b8452f'], intensity: [48, 40], slit: [1, 0.45] },
  // внутренние страницы: голова справа, без переездов; холодный свет вверху, тёплый у заявки
  page:    { side: 1,       yaw: [-1.4, -1.05], color: ['#a9c3f2', '#d6dcea'], intensity: [46, 48], slit: [1, 1] },
  closing: { side: 1,       yaw: [-1.0, -0.7],  color: ['#f3b07c', '#c25a3a'], intensity: [48, 42], slit: [1, 0.5] },
};
const ROOM_BG = '#22201d';
// Щель (в пикселях маски 512): main — ширина основной полосы, gap — расстояние до узкой.
// offset — где стоит луч относительно центра головы (доля ширины головы, в сторону лица).
const GOBO = { main: 30, gap: 62, offset: 0.24, power: 0.5 };
// Переезд головы между сторонами: from/to — положение верха комнаты в долях высоты экрана.
const MOVE = { from: 0.95, to: -0.35 };

export function createStatue({ stage, head = 'david', modelBase = '../statue/models/' }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = HEADS[head] || HEADS.david;
  const compactQ = matchMedia('(max-width: 1020px)');
  const compact = () => compactQ.matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance'});
  } catch {
    stage.classList.add('stage--nogl');
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ROOM_BG);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0.02, 3.4);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshStandardMaterial({ color: '#7d766b', roughness: 1 }));
  wall.position.z = -1.7;
  wall.receiveShadow = true;
  scene.add(wall);
  // слабый общий свет и холодный контровой сзади — чтобы силуэт читался в темноте
  const hemi = new THREE.HemisphereLight('#c9ccd2', '#2d2823', 0.22);
  const rim = new THREE.DirectionalLight('#aebfd8', 0.55);
  scene.add(hemi, rim, rim.target);

  // Маска щели: две вертикальные полосы с жёстким краем —
  // основная шириной с глаз и вторая в треть её ширины, со стороны затылка.
  const gobo = document.createElement('canvas');
  gobo.width = gobo.height = 512;
  const g = gobo.getContext('2d');
  const goboTex = new THREE.CanvasTexture(gobo);
  goboTex.colorSpace = THREE.SRGBColorSpace;
  let lastKey = '';
  function band(x, w, a) {
    const soft = 1.5; // почти без рассеивания
    const gr = g.createLinearGradient(x - w / 2 - soft, 0, x + w / 2 + soft, 0);
    const e = soft / (w + 2 * soft);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(e, `rgba(255,255,255,${a})`);
    gr.addColorStop(1 - e, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - w / 2 - soft, 0, w + 2 * soft, 512);
  }
  // side — плавное значение от 1 (голова справа) до −1 (слева). Узкая полоса не перескакивает:
  // при переезде она сначала наезжает на основную, задерживается на ней и медленно уходит на другую сторону.
  function drawGobo(slit, side) {
    const k = Math.round(slit * 100) / 100;
    const shift = Math.sign(side) * Math.pow(Math.min(1, Math.abs(side)), 1.7); // у середины — медленнее
    const off = Math.round(-shift * GOBO.gap * 2) / 2;
    const key = `${k}|${off}`;
    if (key === lastKey) return;
    lastKey = key;
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    if (k > 0.01) {
      const W = GOBO.main * k;
      band(256, W, 1);                                    // щель шириной с глаз
      band(256 + off, W / 3, 0.85);                       // узкая — в треть основной
    }
    // мягко гасим луч только сверху и снизу — края полос остаются жёсткими
    const vg = g.createLinearGradient(0, 0, 0, 512);
    vg.addColorStop(0, '#000'); vg.addColorStop(0.1, 'rgba(0,0,0,0)'); vg.addColorStop(0.9, 'rgba(0,0,0,0)'); vg.addColorStop(1, '#000');
    g.fillStyle = vg; g.fillRect(0, 0, 512, 512);
    goboTex.needsUpdate = true;
  }

  const spot = new THREE.SpotLight('#fff', 46, 0, 0.42, 0.04, 1.0);
  spot.map = goboTex;
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(compact() ? 1024 : 2048);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.015;
  scene.add(spot, spot.target);

  const pivot = new THREE.Group();
  scene.add(pivot);
  let mesh = null;
  let dirty = true;
  const view = { w: 1, h: 1, bw: 0, s: 1 }; // размеры видимой области на глубине головы

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${modelBase}${head}.glb`).then((gltf) => {
    gltf.scene.updateMatrixWorld(true);
    let src; gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    const pa = src.geometry.attributes.position, pos = new Float32Array(pa.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(src.matrixWorld); pos.set([v.x, v.y, v.z], i * 3); }
    const idx = src.geometry.index.array, keep = [];
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]) > cfg.cut) keep.push(a, b, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(keep);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const bb = geo.boundingBox, lo = Math.max(bb.min.y, cfg.cut), h = bb.max.y - lo;
    geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.max.y + lo) / 2, -(bb.min.z + bb.max.z) / 2);
    const k = cfg.size / h; geo.scale(k, k, k); geo.computeBoundingBox();
    mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#efeae1', roughness: 0.55 }));
    mesh.castShadow = mesh.receiveShadow = true;
    pivot.add(mesh);
    layout();
    dirty = true;
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('stage--ready')));
  }).catch(() => stage.classList.add('stage--nogl'));

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    dirty = true;
    if (!mesh) return;
    const F = compact() ? FRAMES.compact : FRAMES.desktop;
    view.h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    view.w = view.h * camera.aspect;
    view.s = view.h * F.height;
    view.bw = (mesh.geometry.boundingBox.max.x - mesh.geometry.boundingBox.min.x) * view.s;
    view.F = F;
    pivot.scale.setScalar(view.s);
    update();
  }
  // x центра головы для стороны side (1 — справа, -1 — слева)
  const sideX = (side) => {
    const F = view.F || FRAMES.desktop;
    return side * (view.w / 2 - F.visible * view.bw + view.bw / 2);
  };
  addEventListener('resize', layout);

  // Какая комната в кадре и насколько она пройдена
  const rooms = [...document.querySelectorAll('[data-room]')];
  const ease = (t) => t * t * (3 - 2 * t);
  const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  function roomState() {
    const vh = innerHeight;
    let best = null, bestVis = 0;
    for (const el of rooms) {
      const r = el.getBoundingClientRect();
      const vis = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (vis > bestVis) { bestVis = vis; best = { el, r }; }
    }
    if (!best) return null;
    const { el, r } = best;
    const t = Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh * 0.6)));
    // Переезд головы: считаем по положению комнаты-переезда, а не «активной» комнаты,
    // чтобы движение начиналось ещё на предыдущем экране и шло плавно через стык.
    let move = null;
    const i = rooms.indexOf(el);
    for (const cand of [rooms[i], rooms[i + 1]]) {
      if (!cand || !Array.isArray(ROOMS[cand.dataset.room]?.side)) continue;
      const top = cand.getBoundingClientRect().top / vh;
      const m = Math.min(1, Math.max(0, (MOVE.from - top) / (MOVE.from - MOVE.to)));
      if (cand === el || m > 0) move = { room: ROOMS[cand.dataset.room], m };
    }
    return { name: el.dataset.room, t, move };
  }

  const lerp = THREE.MathUtils.lerp;
  const cur = { color: new THREE.Color(ROOMS.hero.color[0]), intensity: 46, slit: 1, yaw: ROOMS.hero.yaw[0], x: 0 };
  const goal = { color: new THREE.Color(), intensity: 46, slit: 1, yaw: 0, x: 0 };
  let active = false, first = true;

  function update() {
    const st = roomState();
    active = !!st;
    if (!st || !mesh) return;
    const R = ROOMS[st.name] || ROOMS.hero;
    const t = ease(st.t);
    goal.color.set(R.color[0]).lerp(new THREE.Color(R.color[1]), t);
    goal.intensity = lerp(R.intensity[0], R.intensity[1], t);
    goal.slit = lerp(R.slit[0], R.slit[1], t);
    goal.yaw = reduce ? R.yaw[1] : lerp(R.yaw[0], R.yaw[1], t);
    if (st.move) {
      // медленный переезд справа налево: голова плывёт через экран и разворачивается к тексту
      const M = st.move.room, m = smoother(st.move.m);
      goal.x = lerp(sideX(M.side[0]), sideX(M.side[1]), m);
      if (!reduce && (st.move.m > 0 || M === R)) goal.yaw = lerp(M.yaw[0], M.yaw[1], m);
    } else goal.x = sideX(Array.isArray(R.side) ? R.side[1] : R.side);
    if (first) { Object.assign(cur, { intensity: goal.intensity, slit: goal.slit, yaw: goal.yaw, x: goal.x }); cur.color.copy(goal.color); first = false; }
  }
  addEventListener('scroll', update, { passive: true });

  function tick() {
    requestAnimationFrame(tick);
    if (!mesh || !active) return;
    const k = reduce ? 1 : 0.06;
    const d = Math.abs(goal.intensity - cur.intensity) + Math.abs(goal.slit - cur.slit) + Math.abs(goal.yaw - cur.yaw) + Math.abs(goal.x - cur.x)
      + Math.abs(goal.color.r - cur.color.r) + Math.abs(goal.color.g - cur.color.g) + Math.abs(goal.color.b - cur.color.b);
    if (d < 0.0008 && !dirty) return;
    cur.color.lerp(goal.color, k);
    cur.intensity = lerp(cur.intensity, goal.intensity, k);
    cur.slit = lerp(cur.slit, goal.slit, k);
    cur.yaw = lerp(cur.yaw, goal.yaw, k);
    cur.x = lerp(cur.x, goal.x, k);

    const F = view.F || FRAMES.desktop;
    pivot.position.set(cur.x, view.h * F.lift, 0);
    pivot.rotation.y = cur.yaw;
    // Луч стоит на месте относительно головы: фронтально, на высоте глаз, смещён к лицу.
    // Голова поворачивается — вертикальные полосы проходят по лицу.
    const eyeY = pivot.position.y + cfg.eye * view.s;
    // сторона плавно меняется во время переезда — от неё зависит, куда смотрит лицо
    const sideK = Math.max(-1, Math.min(1, cur.x / (Math.abs(sideX(1)) || 1)));
    const side = sideK >= 0 ? 1 : -1;
    const bx = cur.x - sideK * GOBO.offset * view.bw;
    spot.position.set(bx - sideK * 0.35, eyeY + 0.35, 3.4);
    spot.target.position.set(bx, eyeY, 0);
    spot.color.copy(cur.color);
    spot.intensity = cur.intensity * GOBO.power * Math.max(0.15, cur.slit);
    rim.position.set(cur.x + sideK * 1.5, eyeY + 1.6, -2.2);
    rim.target.position.set(cur.x, eyeY, 0);
    drawGobo(cur.slit, sideK);
    renderer.render(scene, camera);
    dirty = false;
  }
  layout();
  tick();
  return { renderer, scene };
}
