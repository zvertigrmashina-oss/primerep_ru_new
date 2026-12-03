// Проверка вёрстки (только для разработки): переполнения, ужатые заголовки, висячие короткие слова.
// В консоли: (await import('./dev-check.js')).check()
export function check() {
  const W = document.documentElement.clientWidth;
  const out = { W, pageOverflow: document.documentElement.scrollWidth - W, overflow: [], shrunk: [], hanging: [] };
  document.querySelectorAll('main *, header *, footer *, aside *').forEach((el) => {
    if (el.closest('.proof__strip, .thumbs, .stage, dialog, [popover]')) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX === 'visible' && el.clientWidth > 0 && el.children.length === 0)
      out.overflow.push(`${el.tagName}.${el.className} "${el.textContent.trim().slice(0, 30)}" ${el.scrollWidth}>${el.clientWidth}`);
    const r = el.getBoundingClientRect();
    if (r.right > W + 1 && r.width) out.overflow.push(`OUT ${el.tagName}.${el.className} right=${Math.round(r.right)}`);
  });
  document.querySelectorAll('.hero__title, .h2, .cases__t, .ledger__price .num').forEach((el) => {
    if (el.style.fontSize) out.shrunk.push(`${el.textContent.trim().slice(0, 30)} → ${el.style.fontSize}`);
  });
  document.querySelectorAll('h1,h2,h3,p,li,dt,dd,td,th,summary,figcaption,a,span,b').forEach((el) => {
    if (el.children.length && !/^(P|LI|DD|DT|H1|H2|H3|SUMMARY|FIGCAPTION|TD|TH)$/.test(el.tagName)) return;
    const range = document.createRange(), tn = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) tn.push(w.currentNode);
    let lastTop = null, prev = null;
    for (const n of tn) {
      const re = /[^ \t\n]+/g; let m;
      while ((m = re.exec(n.nodeValue))) {
        range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const rs = range.getClientRects(); if (!rs.length) continue;
        if (lastTop !== null && rs[0].top > lastTop + 4 && prev && /(^|[\s(«])[а-яё]{1,3}$/i.test(prev) && !/ [а-яё]{1,3}$/i.test(prev.slice(-5)))
          out.hanging.push(`"${prev}" in ${el.tagName}: ${el.textContent.trim().slice(0, 40)}`);
        lastTop = rs[rs.length - 1].top; prev = m[0];
      }
    }
  });
  out.overflow = [...new Set(out.overflow)].slice(0, 15);
  out.hanging = [...new Set(out.hanging)].slice(0, 15);
  return out;
}
