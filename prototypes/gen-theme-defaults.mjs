// Тексты по умолчанию для темы — из согласованных макетов (prototypes/home/index.html и build-pages.mjs).
// node prototypes/gen-theme-defaults.mjs prototypes public_html/wp-content/themes/primerep/inc/defaults.json
import fs from 'node:fs';
import path from 'node:path';

const [dir, out] = process.argv.slice(2);
const src = fs.readFileSync(path.join(dir, 'build-pages.mjs'), 'utf8');
const home = fs.readFileSync(path.join(dir, 'home/index.html'), 'utf8');
const wp = JSON.parse(fs.readFileSync(path.join(dir, '_data/wp.json'), 'utf8'));

const lit = (start, end) => { const a = src.indexOf(start); const b = src.indexOf(end, a); return src.slice(a + start.length - 1, b + 1); };
const SERVICES = eval(lit('const SERVICES = [', '];\nconst ROMAN'));
const cut = (from, to, s = home) => { const a = s.indexOf(from); if (a < 0) throw new Error(from); const b = s.indexOf(to, a); return s.slice(a, b + to.length); };
const all = (re, s) => [...s.matchAll(re)];
const inner = (s) => s.trim().replace(/\s+/g, ' ');
// <mark class="hl">x</mark> → ==x== (так проще редактировать в админке)
const marks = (s) => s.replace(/<mark class="hl">([\s\S]*?)<\/mark>/g, '==$1==');

const sec = (id) => { const a = home.indexOf(id); const b = home.indexOf('</section>', a); return home.slice(a, b); };

// ——— Главная ———
const hero = sec('data-room="hero"');
const what = sec('id="what"');
const prices = sec('id="prices"');
const remove = sec('id="remove"');
const who = sec('data-room="who"');
const process_ = sec('id="process"');
const about = sec('id="about"');
const final = sec('id="contact"');
const dossier = sec('id="example"');

const H = {};
H.hero_title = all(/<span>([\s\S]*?)<\/span>(?= |<\/h1>)/g, hero.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[0]).map((m) => marks(m[1])).join('\n');
H.hero_lead = inner(hero.match(/<p class="hero__lead">([\s\S]*?)<\/p>/)[1]);
H.facts = all(/<li><b[^>]*>([\s\S]*?)<\/b>\s*([\s\S]*?)<\/li>/g, hero).map((m) => ({ b: m[1], t: inner(m[2]) }));
H.what_title = marks(what.match(/<h2 class="h2">([\s\S]*?)<\/h2>/)[1]);
H.what_cols = all(/<article>\s*<h3 class="h3">([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>\s*<\/article>/g, what).map((m) => ({ title: m[1], text: inner(m[2]) }));
H.what_prose = inner(what.match(/<p class="prose">([\s\S]*?)<\/p>/)[1]);
H.what_band = all(/<li>([\s\S]*?)<\/li>/g, what.match(/<ul class="band">([\s\S]*?)<\/ul>/)[1]).map((m) => ({ text: m[1] }));
H.prices_title = prices.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1];
H.ledger = all(/<div class="ledger__row"[\s\S]*?<a href="([^"]+)">([\s\S]*?)<\/a><\/h3>\s*<p>([\s\S]*?)<\/p>[\s\S]*?<span class="num">([\s\S]*?)<\/span><small>([\s\S]*?)<\/small>[\s\S]*?data-label="Срок">([\s\S]*?)<\/div>/g, prices)
  .map((m) => ({ url: m[1], name: m[2], desc: inner(m[3]), price: m[4], note: m[5], term: m[6] }));
H.ledger_foot = inner(prices.match(/<p class="ledger__foot">([\s\S]*?)<\/p>/)[1]);
H.audit_title = prices.match(/<p class="audit__title">([\s\S]*?)<\/p>/)[1];
H.audit_text = inner(prices.match(/<div class="audit">[\s\S]*?<\/p>\s*<p>([\s\S]*?)<\/p>/)[1]);
H.exhibit_title = dossier.match(/<h2 class="h2">([\s\S]*?)<\/h2>/)[1];
H.exhibit_lede = inner(dossier.match(/<p class="lede">([\s\S]*?)<\/p>/)[1]);
H.grounds = all(/<li><b>([\s\S]*?)<\/b><span class="grounds__law">([\s\S]*?)<\/span><span>([\s\S]*?)<\/span>(?:<button[^>]*data-goto-exhibit="(\d+)")?/g, dossier)
  .map((m) => ({ b: m[1], law: m[2], s: m[3], ex: m[4] ?? '' }));
H.remove_title = marks(remove.match(/<h2 class="h2">([\s\S]*?)<\/h2>/)[1]);
H.remove_lede = inner(remove.match(/<p class="lede">([\s\S]*?)<\/p>/)[1]);
H.remove_items = all(/<div><dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd><\/div>/g, remove).map((m) => ({ dt: m[1], dd: m[2] }));
H.who_title = who.match(/<h2 class="h2">([\s\S]*?)<\/h2>/)[1];
H.who_lede = inner(who.match(/<p class="lede">([\s\S]*?)<\/p>/)[1]);
H.who_vow = inner(who.match(/<p class="vow">([\s\S]*?)<\/p>/)[1]);
H.who_items = all(/<div><dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd><\/div>/g, who).map((m) => ({ dt: m[1], dd: m[2] }));
H.process_title = process_.match(/<h2 class="h2">([\s\S]*?)<\/h2>/)[1];
H.about_title = marks(about.match(/<h2 class="h2">([\s\S]*?)<\/h2>/)[1]);
H.about_lede = inner(about.match(/<p class="lede">([\s\S]*?)<\/p>/)[1]);
H.about_platforms = inner(about.match(/<p class="platforms"><span>Площадки<\/span>([\s\S]*?)<\/p>/)[1]);
H.about_also = all(/<li>([\s\S]*?)<\/li>/g, about.match(/<div class="also">([\s\S]*?)<\/div>/)[1]).map((m) => ({ text: m[1] }));
H.final_title = marks(final.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1]);
H.final_lede = inner(final.match(/<p class="lede">([\s\S]*?)<\/p>/)[1]);

// ——— Общие блоки ———
const C = {};
C.tg_channel = 'https://t.me/PrimeRepru';
C.tg_person = 'https://t.me/Prime_rep';
C.tg_person_name = 'Андрей';
C.email = 'info@primerep.ru';
C.reviews = all(/<blockquote><p>([\s\S]*?)<\/p><footer><img class="avatar" src="img\/avatar-(m|w)\.jpg"[^>]*><span class="quotes__who">([\s\S]*?)<\/span>/g, sec('id="reviews"'))
  .map((m) => ({ text: m[1], avatar: m[2], who: m[3] }));
C.steps = all(/<li><span class="steps__n"[^>]*>[^<]*<\/span><h3 class="h3">([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/li>/g, process_).map((m) => ({ title: m[1], text: m[2] }));
C.faq = all(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g, sec('id="faq"')).map((m) => ({ q: m[1], a: m[2] }));
const caseSvc = { '/cases/udalenie_statei_zarubezhniy_sait/': 'google' };
C.cases = all(/<li><a href="([^"]+)">\s*<span class="cases__t">([\s\S]*?)<\/span>\s*<span class="cases__story"><span class="cases__was">([\s\S]*?)<\/span> <span class="cases__now">([\s\S]*?)<\/span>/g, sec('id="cases"'))
  .map((m) => ({ url: m[1], title: m[2], was: m[3], now: m[4], svc: caseSvc[m[1]] || 'sites' }));
C.slides = all(/data-src="img\/proof\/([^"]+)" data-w="(\d+)" data-h="(\d+)" data-platform="([^"]*)" data-note="([^"]*)" data-alt="([^"]*)"><img src="[^"]*" alt="" width="800" height="(\d+)"[^>]*><span>([^<]*)/g, dossier)
  .map((m) => ({ file: m[1], w: +m[2], h: +m[3], platform: m[4], note: m[5], alt: m[6], th: +m[7], label: m[8] }));
C.foot_title = 'Есть ситуация?';
C.foot_text = 'Разберём её за&nbsp;15&nbsp;минут — бесплатно и&nbsp;под&nbsp;NDA.';
C.foot_vows = ['Без предоплаты', 'NDA с первого дня', 'Только законные методы', 'Пожизненная гарантия'].map((text) => ({ text }));

// ——— Услуги ———
const terms = (s) => [
  { title: 'Срок исполнения', text: `${s.termRemoval} Мы действуем оперативно, чтобы минимизировать любые риски, связанные с долгосрочным присутствием негативных материалов в поисковой выдаче.` },
  { title: 'Гарантия на удаление', text: 'Мы даём гарантию на результат. Если удалённая ссылка снова появляется в выдаче, мы устраним её бесплатно, исправив ситуацию в кратчайшие сроки.' },
  { title: 'Оплата по результату', text: 'Оплата производится только после полной деиндексации ссылки. Мы приступаем к работе без предоплаты, и вам не нужно платить до того момента, как результат будет достигнут.' },
  { title: 'Прозрачность работы', text: 'Вы будете в курсе каждого этапа работы — от начала до успешного удаления ссылки. Мы предоставляем подробные отчёты и подтверждения по выполнению задачи.' },
];
const bullets = {
  yandex: ['Деиндексация по вашему имени или названию компании', 'Право на забвение, Яндекс Картинки и Карты', 'Если ссылка вернётся — исправим бесплатно'],
  google: ['Деиндексация по правовым основаниям и DMCA', 'Иностранные площадки вне юрисдикции РФ', 'Google Картинки, кэш и отзывы в Google Maps'],
  sites: ['СМИ, компромат-сайты, отзовики, соцсети, форумы', 'Без привлечения внимания и обращения к автору', 'Если материал снова появится — исправим'],
};
const S = {};
for (const s of SERVICES) {
  const slug = s.path.split('/').filter(Boolean).pop();
  const related = wp.related[s.key] || [];
  const ld = s.offerLd;
  S[slug] = {
    key: s.key, name: s.name, h1: s.h1.join('\n'), lead: s.lead,
    price: s.price, price_unit: s.priceUnit, price_note: s.priceNote, price_depends: s.priceDepends || '',
    price_min: String(ld.price || ld.priceSpecification?.minPrice || ''), price_exact: ld.price ? '1' : '', offer_desc: ld.description,
    service_type: s.serviceType,
    facts: s.facts.map(([b, t]) => ({ b, t })),
    when_title: s.whenTitle, when: s.when.map(([title, text]) => ({ title, text })),
    terms_title: s.termsTitle, offer: s.offer, terms: terms(s),
    can_title: s.canTitle,
    can: s.can.map(([title, text, r]) => ({ title, text, link_url: r !== null && related[r] ? related[r].path : '', link_title: r !== null && related[r] ? related[r].title : '' })),
    grounds_title: s.groundsTitle, grounds: s.grounds.map(([b, law, x]) => ({ b, law, s: x })),
    proof: s.proof.join(', '), process_title: s.processTitle, cases: s.cases.join(', '),
    faq: s.faq.map(([q, a]) => ({ q, a })),
    related: related.slice(0, 6).map((p) => p.id).join(', '),
    bullets: bullets[s.key].map((text) => ({ text })),
  };
}

// ——— Раздел «Услуги» ———
const hubSrc = src.slice(src.indexOf('function hubPage()'), src.indexOf('// ————————————————————————————————— БЛОГ'));
const HUB = {
  hero_title: 'Услуги\nпо&nbsp;удалению\nинформации',
  hero_lead: inner(hubSrc.match(/<p class="hero__lead">([\s\S]*?)<\/p>/)[1]),
  facts: all(/<li><b[^>]*>([\s\S]*?)<\/b>\s*([\s\S]*?)<\/li>/g, hubSrc.match(/<ul class="facts">([\s\S]*?)<\/ul>/)[1]).map((m) => ({ b: m[1], t: inner(m[2]) })),
  cards_title: 'Услуги по удалению материалов и деиндексации',
  cards_lede: 'Цену и срок фиксируем в договоре. <strong>100% оплата только после успешного удаления.</strong>',
  compare: all(/<tr><th scope="row">([\s\S]*?)<\/th><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><\/tr>/g, hubSrc).map((m) => ({ param: m[1], a: m[2], b: m[3], c: m[4] })),
  extra_title: 'Что ещё мы удаляем',
  extra_lede: 'Подробные инструкции — в блоге. Если не хотите разбираться сами, сделаем за вас.',
  extra: eval(hubSrc.slice(hubSrc.indexOf('const extra = [') + 14, hubSrc.indexOf('];', hubSrc.indexOf('const extra = [')) + 1)).map(([title, text, url]) => ({ title, text, url })),
  vows_title: 'Почему оплата после результата',
  vows: all(/<li><span class="vows__k">([\s\S]*?)<\/span><p>([\s\S]*?)<\/p><\/li>/g, hubSrc).map((m) => ({ k: m[1], text: m[2] })),
};

fs.writeFileSync(out, JSON.stringify({ home: H, common: C, services: S, hub: HUB }, null, 1));
console.log('ok', Object.keys(H).length, C.reviews.length, C.steps.length, C.faq.length, C.cases.length, Object.keys(S), HUB.compare.length, HUB.extra.length, HUB.vows.length, H.ledger.length, H.grounds.length);
