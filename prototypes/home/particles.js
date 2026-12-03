// Частицы: текст строки собирается из пыли справа налево (обратный «щелчок»).
// Текст элемента перерисовывается на холст по словам (Range → координаты слов),
// из пикселей берём точки, пыль летит к ним, а настоящий текст проявляется маской за пылью.

const STRETCH = [[56, 'ultra-condensed'], [68, 'extra-condensed'], [81, 'condensed'], [94, 'semi-condensed'], [106, 'normal'], [119, 'semi-expanded'], [137, 'expanded'], [999, 'extra-expanded']];
const stretchKw = (v) => { const n = parseFloat(v) || 100; return STRETCH.find(([max]) => n <= max)[1]; };

// Рисуем текст элемента в холст его размера. Возвращает { canvas, w, h }.
export function rasterize(el, scale = 1) {
  const box = el.getBoundingClientRect();
  const w = Math.ceil(box.width), h = Math.ceil(box.height);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
  const g = cv.getContext('2d');
  g.scale(scale, scale);
  g.textBaseline = 'alphabetic';
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.nodeValue;
    if (!/\S/.test(text)) continue;
    const cs = getComputedStyle(node.parentElement);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const size = parseFloat(cs.fontSize);
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    try { g.fontStretch = stretchKw(cs.fontStretch); } catch {}
    g.fillStyle = cs.color;
    const upper = cs.textTransform === 'uppercase';
    const re = /\S+/g; let m;
    while ((m = re.exec(text))) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = range.getClientRects();
      if (!rects.length) continue;
      const r = rects[0];
      const word = upper ? m[0].toUpperCase() : m[0];
      const mt = g.measureText(word);
      const asc = mt.fontBoundingBoxAscent ?? size * 0.8, desc = mt.fontBoundingBoxDescent ?? size * 0.2;
      const base = r.top - box.top + (r.height - (asc + desc)) / 2 + asc;
      g.fillText(word, r.left - box.left, base);
    }
  }
  return { canvas: cv, w, h };
}

// Точки из пикселей холста
export function sample(cv, step, scale = 1) {
  const g = cv.getContext('2d');
  const { data, width, height } = g.getImageData(0, 0, cv.width, cv.height);
  const pts = [];
  const s = Math.max(1, Math.round(step * scale));
  for (let y = 0; y < height; y += s) {
    for (let x = 0; x < width; x += s) {
      const i = (y * width + x) * 4;
      if (data[i + 3] > 110) pts.push({ x: x / scale, y: y / scale, c: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})` });
    }
  }
  return pts;
}

// Общий холст поверх страницы
let layer = null;
function getLayer() {
  if (layer) return layer;
  const cv = document.createElement('canvas');
  cv.className = 'dust-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  const jobs = new Set();
  const fit = () => { const d = Math.min(devicePixelRatio, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
  let running = false;
  function frame(now) {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const job of jobs) if (job(now, g) === false) jobs.delete(job);
    if (jobs.size) requestAnimationFrame(frame); else { running = false; g.clearRect(0, 0, innerWidth, innerHeight); }
  }
  layer = { add(job) { jobs.add(job); if (!running) { running = true; requestAnimationFrame(frame); } } };
  return layer;
}

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const clamp = (v) => Math.max(0, Math.min(1, v));

// Собрать элемент из пыли. Пыль прилетает справа, заполнение идёт справа налево.
export function assemble(el, { travel = 900, spread = 1300, step = 2 } = {}) {
  return new Promise((done) => {
    const { canvas, w } = rasterize(el, 1);
    const pts = sample(canvas, step);
    if (!pts.length) { el.classList.remove('dust-wait'); done(); return; }
    for (const p of pts) {
      const k = 1 - p.x / w;                        // 0 у правого края, 1 у левого
      p.d = k * spread + Math.random() * 220;        // правые — первыми
      p.ox = 60 + Math.random() * 240;               // откуда летит: правее и с разбросом
      p.oy = (Math.random() - 0.5) * 140;
      p.sw = (Math.random() - 0.5) * 3;              // лёгкий вихрь
      p.r = Math.random() < 0.15 ? 1.6 : 1.1;
    }
    const total = spread + 220 + travel;
    const t0 = performance.now();
    el.style.webkitMaskImage = el.style.maskImage = 'linear-gradient(to left, #000 0%, transparent 0%)';
    el.classList.remove('dust-wait');
    getLayer().add((now, g) => {
      const t = now - t0;
      const b = el.getBoundingClientRect();
      // настоящий текст проявляется вслед за осевшей пылью, справа налево
      const rev = clamp((t - travel * 0.85) / spread) * 100;
      const m = `linear-gradient(to left, #000 ${rev}%, transparent ${Math.min(100, rev + 6)}%)`;
      el.style.webkitMaskImage = el.style.maskImage = m;
      for (const p of pts) {
        const u = clamp((t - p.d) / travel);
        if (u <= 0 || u >= 1) continue;
        const e = easeOut(u);
        const x = b.left + p.x + p.ox * (1 - e) + Math.sin(u * 6 + p.sw) * 6 * (1 - e);
        const y = b.top + p.y + p.oy * (1 - e) + Math.cos(u * 5 + p.sw) * 5 * (1 - e);
        g.globalAlpha = Math.min(1, u * 2.2) * (1 - Math.max(0, (u - 0.8) / 0.2));
        g.fillStyle = p.c;
        g.fillRect(x, y, p.r, p.r);
      }
      g.globalAlpha = 1;
      if (t > total) { el.style.webkitMaskImage = el.style.maskImage = ''; done(); return false; }
      return true;
    });
  });
}
