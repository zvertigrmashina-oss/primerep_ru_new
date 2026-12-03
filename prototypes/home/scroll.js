// Свиток со слухами — рисунок цветными карандашами (img/scroll.png, фон прозрачный).
// Картинка режется на три части: верхний валик, лист, нижний валик.
// При прокрутке верхний валик стоит, лист выходит из нижнего, нижний валик опускается.
// Когда свиток раскрыт полностью, надпись медленно рассыпается в пыль (обратный эффект цен).
const LINES = [
  'Его видели на симпосии у Алкивиада — с женой стратега',
  'На агоре шепчут: он задолжал трём менялам из Пирея',
  'Раб из его дома клянётся, что хозяин подкупил судей ареопага',
  'Ночью его колесница стояла у дома гетеры Феодоты',
  'Говорят, его оливковая роща записана на чужое имя',
  'А письма его пахнут чужими духами',
];
// Греческий оттенок без потери читаемости: Л→Λ, Д→Δ, П→Π, Г→Γ, Ф→Φ
const greek = (s) => s.toUpperCase().replace(/Л/g, 'Λ').replace(/Д/g, 'Δ').replace(/П/g, 'Π').replace(/Г/g, 'Γ').replace(/Ф/g, 'Φ');
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);

// Разметка картинки 900×1200 (px исходника): где валики и где поле внутри меандра
const ART = { w: 900, top0: 14, top1: 150, bot0: 1052, bot1: 1192, textX0: 168, textX1: 732 };
const INK = '74, 46, 22'; // сепия, как карандаш на рисунке

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createScroll(host) {
  const cv = host.querySelector('canvas');
  const g = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sec = host.closest('section');
  const art = new Image();
  art.src = new URL('img/scroll.webp', import.meta.url).href;

  let W = 0, H = 0, dpr = 1, geo = null, ink = null, sheet = null, period = 0;
  let reveal = 0, goal = 0;
  let state = 'ink';            // ink → dust → clean
  let dust = null, dust0 = 0;
  let raf = 0;

  // Размер — по холсту (он «прилипает» внутри колонки), длина листа — как на рисунке
  function layout() {
    dpr = Math.min(devicePixelRatio, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    if (!W || !H) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = Math.min((W * 0.94) / ART.w, (H - 12) / (ART.bot1 - ART.top0));
    const w = ART.w * s;
    const topH = (ART.top1 - ART.top0) * s, botH = (ART.bot1 - ART.bot0) * s;
    geo = {
      s, w, x: (W - w) / 2, y: 6, topH, botH,
      bodyH: (ART.bot0 - ART.top1) * s,
    };
    buildSheet();
    buildInk();
    draw();
  }

  // Шаг греческого меандра по вертикали — чтобы удлинять лист без разрыва узора
  function findPeriod() {
    if (period) return period;
    const k = art.naturalWidth / ART.w;
    const x0 = Math.round(92 * k), x1 = Math.round(126 * k), y0 = Math.round(260 * k), y1 = Math.round(960 * k);
    const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
    const cg = c.getContext('2d', { willReadFrequently: true });
    cg.drawImage(art, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    const d = cg.getImageData(0, 0, c.width, c.height).data;
    const row = new Float32Array(c.height);
    for (let y = 0; y < c.height; y++) { let sum = 0; for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; sum += d[i] + d[i + 1] + d[i + 2]; } row[y] = sum; }
    const mean = row.reduce((a, b) => a + b, 0) / row.length;
    for (let y = 0; y < row.length; y++) row[y] -= mean;
    let best = 0, bestLag = Math.round(60 * k);
    for (let lag = Math.round(24 * k); lag < Math.round(220 * k); lag++) {
      let num = 0, n = 0;
      for (let y = 0; y + lag < row.length; y++) { num += row[y] * row[y + lag]; n++; }
      const v = num / n;
      if (v > best) { best = v; bestLag = lag; }
    }
    period = bestLag / k;                      // в пикселях исходника 900×1200
    return period;
  }

  function buildSheet() {
    if (!art.complete || !art.naturalWidth) { sheet = null; return; }
    const { s, w, bodyH } = geo;
    const k = art.naturalWidth / ART.w;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(bodyH * dpr));
    const sg = c.getContext('2d'); sg.setTransform(dpr, 0, 0, dpr, 0, 0);
    const need = bodyH / s;                    // сколько строк исходника нужно
    const nat = ART.bot0 - ART.top1;
    if (need <= nat) {
      sg.drawImage(art, 0, ART.top1 * k, ART.w * k, need * k, 0, 0, w, bodyH);
    } else {
      // голова листа как есть, дальше — повтор средней полосы целым числом шагов меандра, со стыком в растушёвку
      const P = findPeriod();
      const a = 420, seg = P * Math.max(1, Math.round(320 / P)), ov = 18;
      const head = a + seg - ART.top1;
      sg.drawImage(art, 0, ART.top1 * k, ART.w * k, head * k, 0, 0, w, head * s);
      const tile = document.createElement('canvas');
      tile.width = c.width; tile.height = Math.round((seg + ov) * s * dpr);
      const tg = tile.getContext('2d'); tg.setTransform(dpr, 0, 0, dpr, 0, 0);
      tg.drawImage(art, 0, (a - ov) * k, ART.w * k, (seg + ov) * k, 0, 0, w, (seg + ov) * s);
      tg.globalCompositeOperation = 'destination-in';
      // одна заливка на весь кусок: прозрачно вверху (стык в растушёвку), дальше непрозрачно
      const total = (seg + ov) * s;
      const fade = tg.createLinearGradient(0, 0, 0, total);
      fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(ov * s / total, '#000'); fade.addColorStop(1, '#000');
      tg.fillStyle = fade; tg.fillRect(0, 0, w, total);
      for (let y = head; y < need; y += seg) sg.drawImage(tile, 0, (y - ov) * s, w, (seg + ov) * s);
    }
    sheet = c;
  }

  // Надпись сепией, буквы с дрожью руки — на холсте размером с лист
  function buildInk() {
    const { s, w, bodyH } = geo;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(bodyH * dpr));
    const k = c.getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(21);
    const x0 = ART.textX0 * s, maxW = (ART.textX1 - ART.textX0) * s;
    const words = LINES.map(greek).join(' · ').split(' ');
    let size = Math.max(10, maxW / 15), lines;
    for (let n = 0; n < 40; n++) {
      k.font = `500 ${size}px "EB Garamond", "Forum", serif`;
      k.letterSpacing = `${(size * 0.1).toFixed(1)}px`;
      lines = []; let line = '';
      for (const wd of words) {
        const t = line ? line + ' ' + wd : wd;
        if (k.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t;
      }
      if (line) lines.push(line);
      if (lines.length * size * 1.42 + size * 3.6 <= bodyH * 0.86) break;
      size *= 0.95;
    }
    const lh = size * 1.42;
    const block = lines.length * lh + size * 3.2;
    // надпись — у верха листа: читается с первых сантиметров раскрытия
    const natBody = (ART.bot0 - ART.top1) * s;
    const y0 = Math.max(size * 1.6, (natBody - block) / 2 + size * 1.2);
    k.fillStyle = `rgb(${INK})`;
    k.textAlign = 'center';
    k.font = `500 ${size * 1.4}px "EB Garamond", "Forum", serif`;
    k.letterSpacing = `${(size * 0.34).toFixed(1)}px`;
    k.globalAlpha = 0.85;
    k.fillText('ΦΗΜΗ', w / 2, y0);
    // подчерк от руки
    k.strokeStyle = `rgba(${INK}, 0.7)`; k.lineWidth = 1.2; k.lineCap = 'round';
    for (let p = 0; p < 2; p++) {
      k.beginPath();
      k.moveTo(w / 2 - maxW * 0.22 + (r() - 0.5) * 2, y0 + size * 0.6 + (r() - 0.5) * 2);
      k.quadraticCurveTo(w / 2, y0 + size * 0.5 + (r() - 0.5) * 3, w / 2 + maxW * 0.22 + (r() - 0.5) * 2, y0 + size * 0.55);
      k.stroke();
    }
    k.font = `500 ${size}px "EB Garamond", "Forum", serif`;
    k.letterSpacing = `${(size * 0.1).toFixed(1)}px`;
    k.textAlign = 'left';
    lines.forEach((ln, i) => {
      const y = y0 + size * 2.3 + i * lh;
      const ws = ln.split(' ');
      const wsum = ws.reduce((a, wd) => a + k.measureText(wd).width, 0);
      const gap = ws.length < 2 ? 0 : Math.min(size * 0.9, (maxW - wsum) / (ws.length - 1));
      let x = x0 + (maxW - wsum - gap * (ws.length - 1)) / 2;
      for (const wd of ws) {
        const base = (r() - 0.5) * size * 0.08, tilt = (r() - 0.5) * 0.04;
        let cx = x;
        for (const ch of wd) {
          const cw = k.measureText(ch).width;
          k.save();
          k.translate(cx, y + base + (r() - 0.5) * size * 0.06);
          k.rotate(tilt + (r() - 0.5) * 0.06);
          k.letterSpacing = '0px';
          k.globalAlpha = 0.6 + r() * 0.25;
          k.fillText(ch, 0, 0);
          k.globalAlpha *= 0.45;                      // второй проход карандашом
          k.fillText(ch, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9);
          k.restore();
          cx += cw;
        }
        x += k.measureText(wd).width + gap;
      }
    });
    // карандаш неровно ложится на бумагу — выбиваем зерно
    k.globalCompositeOperation = 'destination-out';
    for (let i = 0, n = Math.round(w * bodyH / 4); i < n; i++) {
      k.fillStyle = `rgba(0,0,0,${(r() * 0.8).toFixed(2)})`;
      k.fillRect(r() * w, r() * bodyH, 1 + r() * 1.4, 1 + r());
    }
    k.globalCompositeOperation = 'source-over';
    ink = c;
    if (state !== 'ink') state = 'clean';
  }

  function draw() {
    if (!geo) return;
    g.clearRect(0, 0, W, H);
    if (!art.complete || !art.naturalWidth) return;
    const { s, w, x, y, topH, bodyH, botH } = geo;
    const k = art.naturalWidth / ART.w;                 // если картинку заменят на другое разрешение
    const shown = bodyH * reveal;
    const bodyTop = y + topH;
    if (!sheet) buildSheet();
    // лист: берём верхнюю часть — он «выходит» из нижнего валика
    if (shown > 0.5 && sheet) {
      g.drawImage(sheet, 0, 0, sheet.width, sheet.height * (shown / bodyH), x, bodyTop, w, shown);
      if (state === 'ink' || state === 'dust') {
        g.save();
        const from = state === 'dust' ? dustSweep() : 0;
        g.beginPath(); g.rect(x + from * w, bodyTop, w * (1 - from), shown); g.clip();
        g.globalCompositeOperation = 'multiply';
        g.drawImage(ink, 0, 0, ink.width, ink.height * (shown / bodyH), x, bodyTop, w, shown);
        g.restore();
      }
    }
    // нижний валик: пока свиток свёрнут, он чуть толще — на нём больше бумаги
    const fat = 1 + (1 - reveal) * 0.12;
    const bh = botH * fat, bw = w * (1 + (1 - reveal) * 0.02);
    const by = bodyTop + shown - (bh - botH) * 0.5 - 2 * s;
    g.drawImage(art, 0, ART.bot0 * k, ART.w * k, (ART.bot1 - ART.bot0) * k, x - (bw - w) / 2, by, bw, bh);
    // верхний валик — поверх, неподвижен
    g.drawImage(art, 0, ART.top0 * k, ART.w * k, (ART.top1 - ART.top0) * k, x, y, w, topH);
    if (state === 'dust') drawDust();
  }

  // ——— рассыпание: слева направо, пыль сепии уносится вправо-вверх ———
  const DUR = 8000, SPREAD = 5200;
  function dustSweep() { return clamp((performance.now() - dust0) / SPREAD); }
  function startDust() {
    const k = ink.getContext('2d');
    const { data, width, height } = k.getImageData(0, 0, ink.width, ink.height);
    const step = Math.max(2, Math.round(2 * dpr));
    dust = [];
    for (let yy = 0; yy < height; yy += step) for (let xx = 0; xx < width; xx += step) {
      const a = data[(yy * width + xx) * 4 + 3];
      if (a > 90) dust.push({ x: xx / dpr, y: yy / dpr, a: a / 255, vx: 30 + Math.random() * 160, vy: -20 - Math.random() * 120, w: Math.random() * 6.28, r: Math.random() < 0.25 ? 2.2 : 1.5 });
    }
    dust0 = performance.now();
    state = 'dust';
    loop();
  }
  function drawDust() {
    const { w, x, y, topH } = geo;
    const t = performance.now() - dust0;
    g.fillStyle = `rgb(${INK})`;
    for (const p of dust) {
      const start = (p.x / w) * SPREAD;
      const u = (t - start) / (DUR - SPREAD);
      if (u <= 0 || u >= 1) continue;
      const e = u * u;
      const px = x + p.x + p.vx * e * 1.4 + Math.sin(p.w + u * 7) * 8 * u;
      const py = y + topH + p.y + p.vy * e + Math.cos(p.w + u * 5) * 6 * u;
      g.globalAlpha = p.a * Math.min(1, (1 - u) * 1.4);
      g.fillRect(px, py, p.r, p.r);
    }
    g.globalAlpha = 1;
    if (t > DUR + 100) { state = 'clean'; dust = null; }
  }

  // ——— прокрутка ———
  const compact = matchMedia('(max-width: 1020px)');
  // Раскрывается, пока блок въезжает в экран; дальше раскрытый свиток едет вниз вместе с прокруткой (sticky в CSS)
  function progress() {
    const vh = innerHeight;
    const r = host.getBoundingClientRect();
    if (compact.matches) return clamp((vh * 0.92 - r.top) / (r.height * 0.85));
    return clamp((vh * 0.8 - r.top) / (vh * 0.9));
  }
  function loop() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function tick() {
      reveal += (goal - reveal) * (reduce ? 1 : 0.12);
      if (Math.abs(goal - reveal) < 0.001) reveal = goal;
      if (state === 'ink' && reveal > 0.985) startDust();
      if (state === 'clean' && reveal < 0.35) state = 'ink';
      draw();
      if (reveal !== goal || state === 'dust') raf = requestAnimationFrame(tick);
    });
  }
  function onScroll() { goal = progress(); loop(); }

  new ResizeObserver(layout).observe(cv);
  addEventListener('scroll', onScroll, { passive: true });
  art.onload = () => { layout(); onScroll(); };
  // Шрифт надписи — только здесь и только с нужными буквами (Google Fonts text=)
  const glyphs = [...new Set((LINES.map(greek).join(' · ') + 'ΦΗΜΗ').replace(/\s/g, ''))].join('');
  if (!document.querySelector('link[data-scroll-font]')) {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500&text=${encodeURIComponent(glyphs)}&display=swap` });
    link.dataset.scrollFont = '';
    link.onload = () => document.fonts.load('500 20px "EB Garamond"', 'ΦΗΜΗ').then(() => { layout(); onScroll(); });
    document.head.appendChild(link);
  }
  layout(); onScroll();
}
