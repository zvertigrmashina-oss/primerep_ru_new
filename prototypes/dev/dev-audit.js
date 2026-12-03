// Только для аудита прототипа: структурные проверки отрендеренной страницы.
// Заголовки, картинки, размеры касаний, подписи, дубли id, мелкий текст, битые якоря.
export function audit() {
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open)');
  };
  const out = { page: location.pathname, W: innerWidth, overflowX: document.documentElement.scrollWidth - innerWidth };

  const hs = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => !h.closest('dialog, [popover]'));
  out.h1 = hs.filter((h) => h.tagName === 'H1').length;
  out.headingSkips = [];
  let prev = 1;
  hs.forEach((h) => { const l = +h.tagName[1]; if (l > prev + 1) out.headingSkips.push(`${h.tagName} после H${prev}: ${h.textContent.trim().slice(0, 40)}`); prev = l; });

  const imgs = [...document.images];
  out.imgNoAlt = imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.src.split('/').pop().slice(0, 50));
  out.imgNoSize = imgs.filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).map((i) => i.src.split('/').pop().slice(0, 50));
  out.imgBroken = imgs.filter((i) => i.complete && i.naturalWidth === 0 && !i.closest('[hidden]') && i.loading !== 'lazy').map((i) => i.src.slice(-60));
  out.imgHeavy = imgs.filter((i) => i.naturalWidth > 2 * Math.max(1, i.getBoundingClientRect().width) * devicePixelRatio && i.getBoundingClientRect().width > 0).map((i) => `${i.src.split('/').pop().slice(0, 40)} ${i.naturalWidth}px→${Math.round(i.getBoundingClientRect().width)}px`);

  const targets = [...document.querySelectorAll('a, button, input, select, textarea, summary')].filter(vis);
  const inlineLink = (e) => e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p, li, dd, span');
  out.under24 = targets.filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 24 || r.width < 24) && !inlineLink(e); })
    .map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName}.${String(e.className).split(' ')[0]} ${Math.round(r.width)}×${Math.round(r.height)} «${e.textContent.trim().slice(0, 20)}»`; });
  out.under44 = targets.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 && !inlineLink(e); }).length;
  out.noName = targets.filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim() || e.title || (e.labels && e.labels.length) || e.getAttribute('aria-labelledby')))
    .map((e) => `${e.tagName}.${String(e.className).split(' ')[0]}`);
  out.inputsNoLabel = [...document.querySelectorAll('input:not([type=hidden]), textarea')].filter((i) => !(i.labels && i.labels.length) && !i.getAttribute('aria-label')).map((i) => i.name || i.id);

  const ids = {};
  document.querySelectorAll('[id]').forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
  out.dupIds = Object.entries(ids).filter(([, v]) => v > 1).map(([k]) => k);
  out.brokenAnchors = [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')))].filter((h) => h.length > 1 && !document.getElementById(h.slice(1)));

  out.tinyText = [...new Set([...document.querySelectorAll('body *')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13)
    .map((e) => `${e.tagName}.${String(e.className).split(' ')[0]} ${getComputedStyle(e).fontSize}`))].slice(0, 10);
  // длинные строки текста (читаемость): абзацы шире 80 знаков
  out.longMeasure = [...document.querySelectorAll('p')].filter(vis).filter((p) => { const cs = getComputedStyle(p); const ch = parseFloat(cs.fontSize) * 0.52; return p.getBoundingClientRect().width / ch > 88 && p.textContent.length > 160; })
    .map((p) => `${String(p.className || p.parentElement.className).split(' ')[0]} ≈${Math.round(p.getBoundingClientRect().width / (parseFloat(getComputedStyle(p).fontSize) * 0.52))}зн`).slice(0, 5);
  return out;
}
