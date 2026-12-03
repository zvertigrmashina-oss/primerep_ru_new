// Только для проверки вёрстки в прототипе: прогоняет страницу и собирает проблемы.
// Горизонтальная прокрутка, элементы за краем экрана (кроме каруселей), наложения кнопок, мелкие тач-цели.
export function sweep() {
  const W = document.documentElement.clientWidth;
  const out = { W, pageOverflow: document.documentElement.scrollWidth - W, offscreen: [], tinyTargets: [], clipped: [] };
  const skip = (el) => el.closest('[data-reel], .thumbs, .stage, dialog, [popover], .dust-canvas, .sr-only, .skip, .foot-mark, .trace');
  for (const el of document.querySelectorAll('main *, footer *, header *')) {
    if (skip(el)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (r.right > W + 1 || r.left < -1) out.offscreen.push(`${el.tagName}.${[...el.classList].join('.')} ${Math.round(r.left)}→${Math.round(r.right)}`);
    if (el.matches('a, button') && !el.closest('nav.nav') && (r.height < 32 || r.width < 32) && el.textContent.trim().length < 3) out.tinyTargets.push(`${el.tagName}.${el.className} ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (el.matches('h1, h2, h3, p, dt, dd, li, a, span, b') && el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible' && el.clientWidth > 0) out.clipped.push(`${el.tagName}.${el.className}`);
  }
  out.offscreen = out.offscreen.slice(0, 12); out.tinyTargets = out.tinyTargets.slice(0, 8); out.clipped = out.clipped.slice(0, 8);
  return out;
}
