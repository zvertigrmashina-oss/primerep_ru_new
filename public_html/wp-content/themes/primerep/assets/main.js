// Главная Primerep: типографика, 3D-сцена, досье, форма, липкая панель.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// версия темы из адреса main.js — чтобы после обновления не подхватывались старые модули из кэша
const VER = new URL(import.meta.url).search;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ——— Яндекс Метрика: цели (счётчик — inc/analytics.php) ———
// lead_sent — заявка ушла; tg_click — переход в Telegram; service_click — переход на страницу услуги.
// Откуда пришли на услугу, запоминаем на время сессии: заявка потом показывает, какая статья её привела.
const YM_ID = 98498523;
const goal = (name, params) => { try { window.ym?.(YM_ID, 'reachGoal', name, params); } catch { /* счётчик заблокирован */ } };
const SRC_KEY = 'pr-service-src';
const leadSource = () => { try { return JSON.parse(sessionStorage.getItem(SRC_KEY) || 'null'); } catch { return null; } };
const leadSent = (form) => {
  const src = leadSource();
  goal('lead_sent', { 'Заявка': { [form]: { [location.pathname]: src ? `${src.from} → ${src.place}` : 'без перехода на услугу' } } });
};

// Типографика (неразрывные пробелы) — на сервере, фильтр темы inc/typograph.php


// ——— Крупный капс: самое длинное слово всегда помещается в строку ———
const FIT = '.hero__title span, .h2:not(.h2--quiet), .cases__t, .ledger__price .num, .facts b, .price-card__num, .svc-card__price .num, .svc-card__name, .article-title';
const probe = document.createElement('span');
probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0';
document.body.appendChild(probe);
function fitWords() {
  $$(FIT).forEach((el) => {
    el.style.fontSize = '';
    const cs = getComputedStyle(el);
    ['fontFamily', 'fontWeight', 'fontStretch', 'fontSize', 'letterSpacing', 'textTransform'].forEach((k) => (probe.style[k] = cs[k]));
    const words = el.textContent.split(/[ \t\n]+/).filter(Boolean); // группы с неразрывным пробелом — целиком
    let widest = 0;
    for (const w of words) { probe.textContent = w; widest = Math.max(widest, probe.getBoundingClientRect().width); }
    const room = el.clientWidth || el.parentElement.clientWidth;
    if (widest > room && room > 0) el.style.fontSize = `${Math.floor(parseFloat(cs.fontSize) * (room / widest) * 0.98)}px`;
  });
}
let fitTimer;
document.fonts.ready.then(fitWords);
document.fonts.addEventListener('loadingdone', fitWords);
addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitWords, 120); });

// ——— 3D-голова: подключаем отдельно, чтобы сбой CDN не ломал страницу ———
const stage = $('#stage');
if (stage) {
  import(`./statue.js${VER}`)
    // путь к модели — от файла скрипта, чтобы голова грузилась и на внутренних страницах
    .then(({ createStatue }) => createStatue({ stage, modelBase: new URL('models/', import.meta.url).href }))
    .catch(() => stage.classList.add('stage--nogl'));
  // без WebGL: статичный кадр, который встаёт на сторону головы по комнатам (как в statue.js, конечная сторона)
  const LEFT = new Set(['what', 'process']);
  const watchSides = () => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) stage.classList.toggle('stage--left', LEFT.has(e.target.dataset.room));
    }), { rootMargin: '-50% 0px -50% 0px' });
    $$('[data-room]').forEach((el) => io.observe(el));
  };
  new MutationObserver((_, mo) => {
    if (stage.classList.contains('stage--nogl')) { mo.disconnect(); watchSides(); }
  }).observe(stage, { attributes: true, attributeFilter: ['class'] });
}

// ——— Пример выдачи: ссылка закрывается плашкой, на её месте остаётся след ———
const serp = $('[data-serp]');
let serpTimer;
function runSerp() {
  clearTimeout(serpTimer);
  serp.classList.remove('is-run', 'is-gone');
  void serp.offsetWidth;
  serp.classList.add('is-run');
  serpTimer = setTimeout(() => serp.classList.add('is-gone'), reduce ? 0 : 900);
}
if (serp) {
  const bad = $('[data-serp-bad]', serp);
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { runSerp(); io.disconnect(); } }, { threshold: 0.6 });
  io.observe(serp);
  $('[data-serp-replay]')?.addEventListener('click', runSerp);
  new MutationObserver(() => bad.setAttribute('aria-hidden', serp.classList.contains('is-run') ? 'true' : 'false')).observe(serp, { attributes: true, attributeFilter: ['class'] });
}

// ——— Досье: просмотр скриншотов ———
const ex = $('[data-exhibit]');
if (ex) {
  const thumbs = $$('[data-exhibit-thumbs] button', ex);
  const img = $('[data-exhibit-img]', ex);
  const cap = $('[data-exhibit-cap]', ex);
  const count = $('[data-exhibit-count]', ex);
  const prev = $('[data-exhibit-prev]', ex);
  const next = $('[data-exhibit-next]', ex);
  let i = 0;
  const pad = (n) => String(n).padStart(2, '0');
  function show(n, scroll = true) {
    i = Math.max(0, Math.min(thumbs.length - 1, n));
    const b = thumbs[i];
    thumbs.forEach((t) => t.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'true');
    img.classList.add('is-swapping');
    const nextImg = new Image();
    nextImg.src = `${b.dataset.src}-800.jpg`;
    nextImg.decode().catch(() => {}).finally(() => {
      img.srcset = `${b.dataset.src}-800.jpg 800w, ${b.dataset.src}.jpg 1600w`;
      img.src = `${b.dataset.src}-800.jpg`;
      img.width = +b.dataset.w; img.height = +b.dataset.h;
      img.alt = b.dataset.alt;
      img.classList.remove('is-swapping');
    });
    cap.innerHTML = '';
    cap.append(Object.assign(document.createElement('b'), { textContent: b.dataset.platform }), Object.assign(document.createElement('span'), { textContent: b.dataset.note }));
    count.textContent = `${pad(i + 1)} / ${pad(thumbs.length)}`;
    prev.disabled = i === 0;
    next.disabled = i === thumbs.length - 1;
    const pre = thumbs[i + 1]; if (pre) new Image().src = `${pre.dataset.src}-800.jpg`; // соседний снимок заранее
  }
  thumbs.forEach((b, n) => b.addEventListener('click', () => show(n)));
  // свайп по скриншоту на телефоне
  const stageBtn = $('[data-zoom]', ex);
  let x0 = null, swiped = false;
  stageBtn.addEventListener('pointerdown', (e) => { x0 = e.clientX; swiped = false; });
  stageBtn.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { swiped = true; show(i + (dx < 0 ? 1 : -1), false); }
  });
  stageBtn.addEventListener('click', (e) => { if (swiped) { e.stopImmediatePropagation(); swiped = false; } }, true);
  // стрелки клавиатуры, когда фокус внутри блока
  ex.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1, false); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1, false); }
  });
  prev.addEventListener('click', () => show(i - 1));
  next.addEventListener('click', () => show(i + 1));
  $$('[data-goto-exhibit]').forEach((b) => b.addEventListener('click', () => {
    show(+b.dataset.gotoExhibit, false);
    ex.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }));

  // крупный просмотр
  const dlg = $('[data-zoom-dialog]');
  const slot = $('[data-zoom-slot]', dlg);
  const zcap = $('[data-zoom-cap]', dlg);
  $('[data-zoom]', ex).addEventListener('click', () => {
    const b = thumbs[i];
    const big = Object.assign(document.createElement('img'), { src: `${b.dataset.src}.jpg`, alt: b.dataset.alt, width: +b.dataset.w, height: +b.dataset.h });
    slot.replaceChildren(big);
    zcap.replaceChildren(Object.assign(document.createElement('b'), { textContent: b.dataset.platform }), document.createTextNode(b.dataset.note));
    dlg.showModal();
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

// ——— Форма: проверка, отправка, успех, ошибка ———
const form = $('[data-form]');
if (form) {
  const contact = form.elements.contact;
  const err = $('#contact-err');
  const status = $('[data-form-status]', form);
  const submit = $('[data-submit]', form);
  const fail = $('[data-form-fail]', form);
  const done = $('[data-form-done]', form);
  const body = $('.form__body', form);
  const valid = (v) => /^@?[A-Za-z0-9_]{5,32}$/.test(v.trim()) || v.replace(/\D/g, '').length >= 10;
  function check() {
    const v = contact.value.trim();
    let msg = '';
    if (!v) msg = 'Укажите телефон или ник в Telegram — так мы сможем ответить.';
    else if (!valid(v)) msg = 'Похоже, номер неполный. Пример: +7 900 000-00-00 или @username.';
    err.textContent = msg;
    contact.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  contact.addEventListener('blur', () => { if (contact.value) check(); });
  contact.addEventListener('input', () => { if (contact.getAttribute('aria-invalid') === 'true') check(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    fail.hidden = true;
    if (!check()) { contact.focus(); status.textContent = err.textContent; return; }
    submit.disabled = true; submit.setAttribute('aria-busy', 'true');
    const label = submit.textContent; submit.textContent = 'Отправляем…';
    status.textContent = 'Отправляем заявку';
    try {
      const res = await fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form), credentials: 'same-origin' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.data || 'fail');
      body.hidden = true; done.hidden = false; done.focus();
      leadSent('форма внизу страницы');
      status.textContent = 'Заявка принята. Ответим в течение 15 минут.';
    } catch {
      fail.hidden = false;
      status.textContent = 'Не получилось отправить. Текст сохранён.';
    } finally {
      submit.disabled = false; submit.removeAttribute('aria-busy'); submit.textContent = label;
    }
  });
}

// ——— Липкая панель: появляется после первого экрана, прячется у формы ———
const dock = $('[data-dock]');
const hero = $('.hero');
const contactSec = $('#contact') || $('.site-foot');
if (dock && hero && contactSec) {
  let pastHero = false, atContact = false;
  const sync = () => {
    const show = pastHero && !atContact;
    dock.inert = !show;
    const fab = $('[data-tg-fab]');
    if (fab) fab.inert = !show;
    if (!show) $('#tg-card')?.hidePopover?.();
  };
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }, { threshold: 0.15 }).observe(hero);
  // у формы и в подвале панель не нужна: там свои кнопки
  const near = new Set();
  new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target))); atContact = near.size > 0; sync(); }, { threshold: 0.05 })
    .observe(contactSec);
  const footEl = $('.site-foot');
  if (footEl) new IntersectionObserver(([e]) => { e.isIntersecting ? near.add(footEl) : near.delete(footEl); atContact = near.size > 0; sync(); }, { threshold: 0 }).observe(footEl);
}

// ——— Меню: закрываем после перехода по якорю ———
const menu = $('#menu');
const menuBtn = $('.menu-btn');
menu?.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidePopover(); });
menu?.addEventListener('toggle', (e) => {
  const open = e.newState === 'open';
  menuBtn?.setAttribute('aria-expanded', String(open));
  menuBtn?.querySelector('.sr-only') && (menuBtn.querySelector('.sr-only').textContent = open ? 'Закрыть меню' : 'Меню');
  document.documentElement.style.overflow = open ? 'hidden' : '';
});

// ——— Отзывы: лента со стрелками и счётчиком ———
const reel = $('[data-reel]');
if (reel) {
  const items = $$('blockquote', reel);
  const prev = $('[data-reel-prev]');
  const next = $('[data-reel-next]');
  const count = $('[data-reel-count]');
  const pad = (n) => String(n).padStart(2, '0');
  const step = () => items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(reel).columnGap || 0);
  const current = () => Math.round(reel.scrollLeft / step());
  function sync() {
    const i = current();
    const perView = Math.max(1, Math.round(reel.clientWidth / step()));
    const last = Math.min(items.length, i + perView);
    count.textContent = perView > 1 ? `${pad(i + 1)}–${pad(last)} / ${pad(items.length)}` : `${pad(i + 1)} / ${pad(items.length)}`;
    prev.disabled = reel.scrollLeft <= 2;
    next.disabled = reel.scrollLeft + reel.clientWidth >= reel.scrollWidth - 2;
  }
  // переходим ровно к соседней карточке, а не «на ширину» — не останавливаемся посередине
  const go = (d) => {
    const i = Math.max(0, Math.min(items.length - 1, current() + d));
    reel.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  reel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  let t;
  reel.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(sync, 60); }, { passive: true });
  addEventListener('resize', sync);
  sync();
}

// ——— Попап «Оставить заявку» ———
const lead = $('[data-lead]');
if (lead) {
  const form = $('[data-lead-form]', lead);
  const body = $('.lead__body', lead);
  const done = $('[data-lead-done]', lead);
  const fail = $('[data-lead-fail]', lead);
  const status = $('[data-lead-status]', lead);
  const send = $('[data-lead-send]', lead);
  const f = form.elements;
  let opener = null;

  function open(e) {
    e.preventDefault();
    opener = e.currentTarget;
    $('#tg-card')?.hidePopover?.();
    $('#menu')?.hidePopover?.();
    lead.showModal();
    setTimeout(() => f['your-name'].focus(), 60);
  }
  function close() { lead.close(); }
  $$('[data-lead-open]').forEach((a) => a.addEventListener('click', open));
  $$('[data-lead-close]', lead).forEach((b) => b.addEventListener('click', close));
  lead.addEventListener('click', (e) => { if (e.target === lead) close(); });
  lead.addEventListener('close', () => {
    if (!done.hidden) { form.reset(); done.hidden = true; body.hidden = false; }
    opener?.focus();
  });

  // маска телефона: +7 (999) 999-99-99
  const phone = f['your-phone'];
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '');
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (!d.startsWith('7')) d = '7' + d;
    d = d.slice(0, 11);
    const p = d.slice(1);
    let out = '+7';
    if (p.length) out += ' (' + p.slice(0, 3);
    if (p.length >= 3) out += ')';
    if (p.length > 3) out += ' ' + p.slice(3, 6);
    if (p.length > 6) out += '-' + p.slice(6, 8);
    if (p.length > 8) out += '-' + p.slice(8, 10);
    phone.value = out;
  });

  const rules = {
    'your-name': (v) => (v.trim() ? '' : 'Как к вам обращаться? Можно только имя.'),
    'your-phone': (v) => (v.replace(/\D/g, '').length === 11 ? '' : 'Укажите номер полностью: +7 (999) 999-99-99.'),
    'your-email': (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Похоже, в адресе опечатка: нужен вид name@example.ru.'),
  };
  function check(name) {
    const el = f[name];
    const msg = rules[name](el.value);
    $('#' + el.getAttribute('aria-describedby'), lead).textContent = msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  Object.keys(rules).forEach((n) => {
    f[n].addEventListener('blur', () => { if (f[n].value) check(n); });
    f[n].addEventListener('input', () => { if (f[n].getAttribute('aria-invalid') === 'true') check(n); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    fail.hidden = true;
    const bad = Object.keys(rules).filter((n) => !check(n));
    if (bad.length) { f[bad[0]].focus(); status.textContent = 'Проверьте поля формы'; return; }
    send.disabled = true; send.setAttribute('aria-busy', 'true');
    const sendText = send.querySelector('span') || send;
    const label = sendText.textContent; sendText.textContent = 'Отправляем…';
    try {
      const res = await fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form), credentials: 'same-origin' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.data || 'fail');
      body.hidden = true; done.hidden = false; done.focus();
      leadSent('всплывающая форма');
      status.textContent = 'Благодарим! Мы вскоре с вами свяжемся.';
    } catch {
      fail.hidden = false;
      status.textContent = 'Не получилось отправить. Данные сохранены.';
    } finally {
      send.disabled = false; send.removeAttribute('aria-busy'); sendText.textContent = label;
    }
  });
}

// ——— Синяя полоса под ключевым словом загорается, когда заголовок в кадре ———
const hlio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-lit'); hlio.unobserve(e.target); } }), { threshold: 0.6 });
$$('.hl, .ul').forEach((m) => hlio.observe(m));

// ——— Цены: каждая строка собирается из пыли справа налево ———
// Строку прячем, только когда она подходит к экрану: до этого цены видны в вёрстке — и людям без прокрутки, и роботам
const rows = $$('.ledger__row');
const nearView = (els, fn) => {
  // вход сверху (прокрутка назад) — элемент уже на экране, его не прячем и не анимируем
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); if (e.boundingClientRect.top >= 0) fn(e.target); } }), { rootMargin: '0px 0px 35% 0px' });
  els.forEach((el) => io.observe(el));
};
if (rows.length && !reduce) {
  import(`./particles.js${VER}`).then(({ assemble }) => {
    let queue = Promise.resolve();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const row = e.target;
      // строки идут одна за другой, с нахлёстом
      queue = queue.then(() => document.fonts.ready).then(() => { assemble(row); return new Promise((ok) => setTimeout(ok, 450)); });
    }), { threshold: 0.55 });
    nearView(rows, (r) => {
      r.classList.add('dust-wait');
      io.observe(r);
      // страховка: если сборка так и не началась (вкладка в фоне, сбой), строка не остаётся пустой
      setTimeout(() => { if (r.classList.contains('dust-wait')) r.classList.toggle('dust-wait', false); }, 8000);
    });
  }).catch(() => {});
}

// ——— Свиток со слухами ———
const scrollHost = $('[data-scroll]');
// модуль, рисунок и шрифт свитка грузятся, только когда блок подходит к экрану
if (scrollHost) {
  const sio = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    sio.disconnect();
    import(`./scroll.js${VER}`).then(({ createScroll }) => createScroll(scrollHost)).catch(() => { scrollHost.hidden = true; });
  }, { rootMargin: '900px 0px' });
  sio.observe(scrollHost);
}

// ——— «Оставить заявку»: синий отрезок один раз обходит кнопку и остаётся в правом нижнем углу ———
const TRACE_W = 5;                   // толщина линии, px
const traced = new WeakSet();
function trace(btn) {
  if (traced.has(btn)) return;
  traced.add(btn);
  btn.classList.add('has-trace');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.classList.add('trace'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  svg.appendChild(path); btn.appendChild(svg);
  function geom() {
    const w = btn.offsetWidth, h = btn.offsetHeight, o = TRACE_W / 2;
    // линия идёт по самой кнопке, по её краю изнутри
    const rw = w - TRACE_W, rh = h - TRACE_W;
    svg.style.left = `${-btn.clientLeft}px`; svg.style.top = `${-btn.clientTop}px`;
    svg.setAttribute('width', w); svg.setAttribute('height', h);
    path.setAttribute('d', `M${o} ${o}H${rw + o}V${rh + o}H${o}Z`);
    path.style.strokeWidth = TRACE_W;
    const P = 2 * (rw + rh), L = h; // в углу остаётся: половина высоты вверх + столько же влево
    const end = rw + rh - L / 2;    // начало отрезка на контуре (от левого верхнего угла по часовой)
    path.style.strokeDasharray = `${L} ${P - L}`;
    return { P, end };
  }
  let { P, end } = geom();
  if (reduce) { path.style.strokeDashoffset = -end; return; }
  path.animate([
    { strokeDashoffset: -(end - P), opacity: 0 },
    { opacity: 1, offset: 0.08 },
    { strokeDashoffset: -end, opacity: 1 },
  ], { duration: 1700, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
  new ResizeObserver(() => { ({ P, end } = geom()); path.getAnimations().forEach((a) => a.finish()); path.style.strokeDashoffset = -end; }).observe(btn);
}
// в стеклянных плашках (меню, липкая панель) уголок не рисуем: он выпадает за скруглённый край
const leadBtns = $$('[data-lead-open]').filter((b) => !b.closest('.menu, .dock') && parseFloat(getComputedStyle(b).borderTopLeftRadius) === 0);
const tio = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  if (e.target.closest('.dock[inert]')) return;   // панель ещё не появилась
  tio.unobserve(e.target);
  setTimeout(() => trace(e.target), 250);
}), { threshold: 1 });
leadBtns.forEach((b) => tio.observe(b));
// кнопка на липкой панели — когда панель выезжает

// ——— «О нас»: цифры набегают ———
const counters = $$('[data-count]');
if (counters.length && !reduce) {
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1600;
    (function step(now) {
      const u = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - u, 4)));
      el.textContent = v;
      if (u < 1) requestAnimationFrame(step);
    })(t0);
  }), { threshold: 0.8 });
  // ноль ставим, только когда цифра подходит к экрану: в вёрстке остаётся настоящее значение
  nearView(counters, (c) => { c.textContent = '0'; cio.observe(c); });
}

// ——— Подвал: по огромному имени проходит щель света ———
const mark = $('[data-foot-mark]');
if (mark) {
  const word = mark.firstElementChild;
  // щель останавливается на второй «R» (PRIME·R·EP): центр буквы в процентах ширины слова
  let stopAt = 70;
  const measureStop = () => {
    const text = word.firstChild;
    const i = text.nodeValue.indexOf('R', 2);
    if (i < 0) return;
    const range = document.createRange(); range.setStart(text, i); range.setEnd(text, i + 1);
    const rr = range.getBoundingClientRect(), wr = word.getBoundingClientRect();
    if (wr.width) stopAt = ((rr.left + rr.width / 2 - wr.left) / wr.width) * 100;
  };
  // ход щели привязан к прокрутке: начинается, когда имя показалось, и доходит до «R» к самому низу страницы
  const upd = () => {
    const r = mark.getBoundingClientRect();
    const remaining = document.documentElement.scrollHeight - (scrollY + innerHeight);
    const endTop = r.top - remaining;
    const u = Math.max(0, Math.min(1, (innerHeight - r.top) / Math.max(1, innerHeight - endTop)));
    const e = 1 - Math.pow(1 - u, 2);
    mark.style.setProperty('--x', `${(-8 + (stopAt + 8) * e).toFixed(2)}%`);
  };
  addEventListener('scroll', upd, { passive: true });
  // имя растягивается ровно на ширину контейнера
  const fit = () => {
    word.style.fontSize = '';
    const ratio = mark.clientWidth / word.scrollWidth;
    word.style.fontSize = (parseFloat(getComputedStyle(word).fontSize) * ratio * 0.995).toFixed(1) + 'px';
    measureStop(); upd();
  };
  document.fonts.ready.then(fit); addEventListener('resize', fit); upd();
}

// ——— Виджет Telegram: уведомление «1» через 20 секунд на сайте, гаснет после первого открытия карточки ———
const tgCard = $('#tg-card');
const tgFab = $('[data-tg-fab]');
const NOTE_AFTER = new URLSearchParams(location.search).has('note') ? 1500 : 20000; // ?note — быстро проверить
const dockTg = $('.dock__tg');
setTimeout(() => {
  if (tgFab && !tgFab.classList.contains('is-seen')) { tgFab.classList.add('has-note'); tgFab.setAttribute('aria-label', 'Задать вопрос в Telegram — новое сообщение'); }
  if (dockTg && !dockTg.classList.contains('is-seen')) dockTg.classList.add('has-note'); // на телефоне значок — на кнопке в панели
}, NOTE_AFTER);
tgCard?.addEventListener('toggle', (e) => { if (e.newState === 'open') { tgFab?.classList.add('is-seen'); dockTg?.classList.remove('has-note'); dockTg?.classList.add('is-seen'); } });

// ——— Статья: полоса прогресса чтения и текущий раздел в оглавлении ———
const progressBar = $('[data-read-progress]');
const prose = $('.prose');
if (progressBar && prose) {
  const tocLinks = $$('.toc a[href^="#"]');
  const heads = tocLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const onRead = () => {
    const r = prose.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight * 0.6)));
    progressBar.style.transform = `scaleX(${u.toFixed(4)})`;
    let cur = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * 0.3) cur = i; });
    tocLinks.forEach((a, i) => a.classList.toggle('is-active', i === cur && r.top < innerHeight * 0.3));
  };
  addEventListener('scroll', onRead, { passive: true }); onRead();
}

// ——— Метрика: клики в Telegram и переходы на услуги — с местом на странице ———
const PLACES = [
  ['.inline-svc', 'блок услуг в статье'], ['.prose', 'ссылка в тексте'], ['.case-sum', 'карточка кейса'], ['.post-cta', 'карточка в ленте'],
  ['.cta-band', 'призыв'], ['.svc-card, .svc-cards', 'карточка услуги'], ['.price-card', 'цена'],
  ['.hero', 'первый экран'], ['.site-head, #menu', 'шапка'], ['[data-dock]', 'нижняя панель'],
  ['#tg-card, [data-tg-fab]', 'виджет Telegram'], ['.lead', 'форма'], ['.site-foot', 'подвал'],
];
const placeOf = (el) => (PLACES.find(([sel]) => el.closest(sel)) || [, el.closest('section[class]')?.classList[0] || 'страница'])[1];
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a) return;
  let url;
  try { url = new URL(a.href, location.href); } catch { return; }
  const place = placeOf(a);
  if (url.hostname === 't.me') { goal('tg_click', { 'Telegram': { [place]: location.pathname } }); return; }
  const ours = url.hostname === location.hostname || url.hostname.endsWith('primerep.ru');
  if (!ours || !url.pathname.startsWith('/services/') || url.pathname === location.pathname) return;
  goal('service_click', { 'Переход на услугу': { [url.pathname]: { [location.pathname]: place } } });
  try { sessionStorage.setItem(SRC_KEY, JSON.stringify({ from: location.pathname, place })); } catch { /* приватный режим */ }
}, { capture: true });
