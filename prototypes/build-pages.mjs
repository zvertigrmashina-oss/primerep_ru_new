// Сборка внутренних страниц прототипа: node prototypes/build-pages.mjs
// Шапка, подвал, попапы, отзывы, досье и форма берутся с главной (home/index.html),
// контент — из выгрузки WordPress (_data/wp.json) и данных ниже.
// В теме WordPress это будут шаблоны и template parts; здесь — статичные HTML для согласования дизайна.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const home = fs.readFileSync(path.join(here, 'home/index.html'), 'utf8');
const wp = JSON.parse(fs.readFileSync(path.join(here, '_data/wp.json'), 'utf8'));
const plural = (n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many; };
const WP = 'http://localhost:8080'; // картинки статей — из локальной копии WordPress

// ——— части главной ———
const cut = (from, to, src = home) => {
  const a = src.indexOf(from);
  if (a < 0) throw new Error('нет фрагмента: ' + from.slice(0, 60));
  const b = src.indexOf(to, a);
  if (b < 0) throw new Error('нет конца фрагмента: ' + to.slice(0, 60));
  return src.slice(a, b + to.length);
};
const fixPaths = (s) => s.replace(/(["\s,])img\//g, '$1/home/img/').replace('src="main.js"', 'src="/home/main.js"');
const toHomeAnchors = (s) => s.replace(/href="#(about|reviews|faq)"/g, 'href="/#$1"');

const HEADER = toHomeAnchors(cut('<header class="site-head">', '</header>'));
const FOOTER = toHomeAnchors(fixPaths(cut('<footer class="site-foot"', '</footer>')));
const TAIL = fixPaths(home.slice(home.indexOf('<!-- Липкая панель'), home.indexOf('</body>')));
const REVIEWS = fixPaths(cut('<section class="paper paper--deep sec" id="reviews">', '</section>'));
const FINAL = cut('<section class="room sec sec--room final" id="contact" data-room="final">', '</section>')
  .replace('data-room="final"', 'data-room="closing"');
const STEPS = cut('<ol class="steps">', '</ol>');
const CASES = [...cut('<ul class="cases">', '</ul>').matchAll(/<li>[\s\S]*?<\/li>/g)].map((m) => m[0]);
const FAQ_GENERAL = [...cut('<div class="faq">', '</div>', home.slice(home.indexOf('id="faq"'))).matchAll(/<details>[\s\S]*?<\/details>/g)].map((m) => m[0]);
const EXHIBIT_LIS = [...cut('<ol class="thumbs" data-exhibit-thumbs hidden>', '</ol>').matchAll(/<li>[\s\S]*?<\/li>/g)].map((m) => fixPaths(m[0]));
const ZOOM = cut('<dialog class="zoom" data-zoom-dialog', '</dialog>');
const HEAD_FONTS = home.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]+>/)[0];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ruDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '');
const minutes = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'минута' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'минуты' : 'минут'} чтения`;
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function crumbs(items) {
  const li = items.map(([name, href], i) => (i === items.length - 1
    ? `<li aria-current="page">${name}</li>`
    : `<li><a href="${href}">${name}</a></li>`)).join('');
  return `<nav class="crumbs" aria-label="Хлебные крошки"><ol>${li}</ol></nav>`;
}
const crumbsLd = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name: name.replace(/&nbsp;/g, ' '), item: 'https://primerep.ru' + href })),
});

function page({ title, desc, canonical, body, ld = [], stage = false, cls = '' }) {
  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ece8e0">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1a1917">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="https://primerep.ru${canonical}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${HEAD_FONTS}
<link rel="stylesheet" href="/home/site.css">
<link rel="stylesheet" href="/home/pages.css">
${ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body class="${cls}">
<a class="skip" href="#main">Перейти к содержимому</a>
${stage ? '<div class="stage" id="stage" aria-hidden="true"></div>\n' : ''}${HEADER}

<main id="main">
${body}
</main>

${FOOTER}

${TAIL}</body>
</html>
`;
  // На страницах без формы «Контакты» и запасные ссылки кнопок ведут к форме на главной
  return body.includes('id="contact"') ? html : html.replaceAll('href="#contact"', 'href="/#contact"');
}

function write(rel, html) {
  const f = path.join(here, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
  console.log('собрано:', rel, Math.round(html.length / 1024) + ' КБ');
}

// ——— общие блоки страниц ———
const heroActions = `<div class="actions">
        <a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
        <a class="btn btn--line" href="https://t.me/PrimeRepru" rel="noopener">Написать в Telegram</a>
      </div>`;

function exhibit(order, heading = 'Как выглядит удаленный материал?') {
  const lis = order.map((i) => EXHIBIT_LIS[i]).map((li, n) => (n === 0 ? li.replace('<button type="button"', '<button type="button" aria-current="true"') : li.replace(' aria-current="true"', '')));
  const first = lis[0];
  const g = (attr) => first.match(new RegExp(`data-${attr}="([^"]+)"`))[1];
  return `<div class="dossier__head">
        <h2 class="h2">${heading}</h2>
        <p class="lede">Это не макеты, а скриншоты из реальных дел: материал удалён с площадки или скрыт в поиске. Адреса и имена закрыты, на каждом снимке стоит водяной знак Primerep.</p>
      </div>
      <div class="exhibit" data-exhibit>
        <figure class="exhibit__stage">
          <button class="exhibit__open" type="button" data-zoom aria-label="Открыть скриншот крупно">
            <img src="${g('src')}-800.jpg" srcset="${g('src')}-800.jpg 800w, ${g('src')}.jpg 1600w" sizes="(min-width: 1021px) 62vw, 100vw" alt="${g('alt')}" width="${g('w')}" height="${g('h')}" data-exhibit-img>
          </button>
        </figure>
        <div class="exhibit__bar">
          <p class="exhibit__cap" data-exhibit-cap aria-live="polite"><b>${g('platform')}</b><span>${g('note')}</span></p>
          <div class="exhibit__nav">
            <span class="exhibit__count num" data-exhibit-count>01 / ${String(lis.length).padStart(2, '0')}</span>
            <button class="arrow" type="button" data-exhibit-prev aria-label="Предыдущий скриншот" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
            <button class="arrow" type="button" data-exhibit-next aria-label="Следующий скриншот"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
          </div>
        </div>
        <ol class="thumbs" data-exhibit-thumbs hidden>
            ${lis.join('\n            ')}
        </ol>
      </div>`;
}

function grounds(list) {
  return `<ol class="grounds__list">
          ${list.map(([b, law, s]) => `<li><b>${b}</b><span class="grounds__law">${law}</span><span>${s}</span></li>`).join('\n          ')}
        </ol>`;
}

function postCard(p, { big = false, lazy = true } = {}) {
  const img = p.thumb ? `<img src="${WP}${p.thumb}" alt="" width="1456" height="816"${lazy ? ' loading="lazy"' : ''}>` : '';
  return `<article class="post-card${big ? ' post-card--big' : ''}">
        <a class="post-card__link" href="${p.path}">
          <span class="post-card__img">${img}</span>
          <span class="post-card__meta"><span class="chip">${p.cat}</span><time datetime="${p.date}">${ruDate(p.date)}</time><span>${minutes(p.minutes)}</span></span>
          <${big ? 'h2' : 'h3'} class="post-card__title">${p.title}</${big ? 'h2' : 'h3'}>
          ${p.excerpt ? `<span class="post-card__excerpt">${esc(p.excerpt)}</span>` : ''}
        </a>
      </article>`;
}

function faqLd(pairs) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: pairs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
}
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
const generalPairs = FAQ_GENERAL.map((d) => [strip(d.match(/<summary>([\s\S]*?)<\/summary>/)[1]), strip(d.match(/<p>([\s\S]*?)<\/p>/)[1])]);

// ————————————————————————————————— УСЛУГИ (данные) —————————————————————————————————
const SERVICES = [
  {
    key: 'yandex', path: '/services/udalenie-ssylki-iz-yandeks-vydachi/',
    name: 'Удаление ссылки из Яндекс выдачи',
    title: 'Удаление ссылки из Яндекс выдачи: быстро и с гарантией',
    desc: 'Предлагаем удаление ссылки из Яндекс. Решаем ситуацию в течении 10 рабочих дней. Оплата после выполнения задачи, работаем с 2019 года. Легально и надежно',
    h1: ['Удаление ссылки', 'из&nbsp;Яндекс выдачи'],
    lead: 'Удалим из&nbsp;поиска Яндекса ссылку, страницу, фото или номер телефона — для компании, бренда, персоны или медийной личности',
    price: '90 000 ₽', priceUnit: 'за 1 ссылку', priceNote: 'от 2 ссылок — скидка',
    facts: [['90 000 ₽', 'за 1 ссылку, от 2 ссылок — скидка'], ['от 10 дней', 'срок деиндексации'], ['Без предоплаты', 'оплата по результату']],
    whenTitle: 'Когда стоит удалить ссылку из выдачи Яндекса?',
    when: [
      ['Ваши права нарушены', 'Кто-то разместил клевету, негативные отзывы или недостоверные материалы, наносящие вред вашей репутации.'],
      ['Старые данные не актуальны', 'В выдаче Яндекс остались забытые аккаунты, страницы или сайты, которыми вы не управляете, продолжают всплывать в выдаче.'],
      ['Нужно защитить репутацию', 'Негативные ссылки разрушают доверие клиентов, ослабляют деловые связи и негативно влияют на прибыль.'],
    ],
    termsTitle: 'Цена удаления ссылки из поиска Яндекса и условия',
    offer: 'Удаляем информацию из Яндекса: нежелательные ссылки, страницы и фото исчезают из поисковой выдачи, а вместе с ними — негативное влияние на репутацию и бизнес.',
    termRemoval: 'Удаление ссылки из Яндекса занимает от 10 дней.',
    canTitle: 'Какую информацию можно удалить из поиска Яндекса',
    can: [
      ['Статьи и публикации', 'Негативные статьи, посты и страницы о вас или компании в выдаче по имени или бренду.', null],
      ['Устаревшие страницы', 'Забытые аккаунты, старые страницы и сайты, которыми вы не управляете.', null],
      ['Право на забвение', 'Устаревшая или недостоверная информация — через форму права на забвение в Яндексе (264-ФЗ). Заявление готовим сами: по самостоятельным заявкам Яндекс часто отказывает.', 2],
      ['Сохранённые копии', 'Кэш уже удалённых страниц, который продолжает показываться в поиске.', 3],
      ['Отзывы на Яндекс Картах', 'Ложные и заказные отзывы о компании на картах и в справочнике.', 4],
      ['Фото и номер телефона', 'Фото, опубликованные без вашего согласия, и личный номер телефона — в поиске и Яндекс Картинках.', 5],
    ],
    groundsTitle: 'Законные основания для деиндексации в Яндексе',
    grounds: [
      ['Право на забвение', '264-ФЗ', 'Устаревшая или недостоверная информация в поиске'],
      ['Честь, достоинство и деловая репутация', 'ст. 152 ГК РФ', 'Клевета и ложные факты'],
      ['Авторские права', 'ст. 1255 ГК РФ', 'Контент, нарушающий авторские права или товарный знак'],
      ['Частная жизнь и личная тайна', 'ст. 23 и 24 Конституции РФ', 'Личные фото, видео, переписка и данные'],
    ],
    proof: [0, 1, 5, 6, 9],
    processTitle: 'Как происходит удаление ссылки?',
    cases: [0, 1],
    faq: [
      ['Сколько стоит удалить несколько ссылок?', '90 000 ₽ за одну ссылку. От двух ссылок действует скидка, точную сумму назовём после бесплатного аудита и зафиксируем в договоре.'],
      ['Что если ссылка снова появится в выдаче?', 'Исправим бесплатно. Гарантия на результат записана в договоре: если удалённая ссылка снова появляется в выдаче, мы устраним её в кратчайшие сроки.'],
      ['Можно ли самому удалить информацию через форму права на забвение?', 'Да, форма есть в справке Яндекса. Но по самостоятельным заявкам часто приходит отказ: нужны точные ссылки и основания по 264-ФЗ. Мы готовим заявление с юристом, а если форма не подходит — используем другие законные основания.'],
      ['Как удалить номер телефона и фото из поиска Яндекса?', 'Сначала убираем источник — страницу или пост на сайте, затем добиваемся деиндексации и удаления из Яндекс Картинок. Если площадка отказывается, опираемся на право на неприкосновенность частной жизни и закон о персональных данных.'],
      ['Удаляется ли материал с самого сайта или только из выдачи?', 'Деиндексация убирает ссылку из поиска Яндекса, сама страница может остаться доступной по прямой ссылке. Если нужно удалить материал с площадки, подойдёт услуга «Удаление информации с различных сайтов».'],
      ['Чем деиндексация отличается от удаления?', 'Деиндексация — исключение страницы из поискового индекса: по имени или бренду её больше не найти. Удаление — когда материала нет и на самом сайте. Часто мы делаем и то, и другое.'],
    ],
    offerLd: { '@type': 'Offer', price: '90000', priceCurrency: 'RUB', description: 'За 1 ссылку. От 2 ссылок — скидка. Оплата после деиндексации.', availability: 'https://schema.org/InStock' },
    serviceType: 'Деиндексация ссылок в Яндексе',
  },
  {
    key: 'google', path: '/services/udalenie-ssylki-iz-google-vydachi/',
    name: 'Удаление ссылки из Google выдачи',
    title: 'Удаление ссылки из Google выдачи быстро и с гарантией',
    desc: 'Выполним удаление ссылки из Google выдачи с гарантией результата. Предоставляем профессиональные услуги по деиндексации контента. Оплата по факту выполнения.',
    h1: ['Удаление ссылки', 'из&nbsp;Google выдачи'],
    lead: 'Удалим ссылку из&nbsp;Гугла: деиндексация в&nbsp;Google для компании, бренда, персоны или медийной личности',
    price: 'от 150 000 ₽', priceUnit: 'за 1 ссылку', priceNote: 'цена зависит от ссылки',
    facts: [['от 150 000 ₽', 'цена зависит от ссылки'], ['от 10 дней', 'срок деиндексации'], ['Без предоплаты', 'оплата по результату']],
    whenTitle: 'Когда стоит удалить ссылку из выдачи Google?',
    when: [
      ['Ваши права были нарушены', 'В выдаче Google опубликована клевета или ложная информация, наносящая ущерб вашей репутации.'],
      ['Старые данные не актуальны', 'В выдаче Google остались забытые аккаунты, страницы или сайты, которыми вы не управляете, продолжают всплывать в выдаче.'],
      ['Нужно защитить репутацию', 'Негативные ссылки разрушают доверие клиентов, ослабляют деловые связи и негативно влияют на прибыль.'],
    ],
    termsTitle: 'Цена деиндексации в Google и условия',
    offer: 'Удаляем нежелательные ссылки и информацию из Гугла — из поисковой выдачи, картинок и карт, — чтобы защитить вашу репутацию и устранить негативное влияние на бизнес.',
    priceDepends: 'Цена зависит от ссылки: площадки, юрисдикции и правового основания. Точную цену назовём после бесплатного аудита.',
    termRemoval: 'Удаление ссылки занимает от 10 дней.',
    canTitle: 'Что можно удалить из выдачи Google',
    can: [
      ['Статьи и публикации', 'Негативные статьи и страницы о вас или компании в выдаче по имени или бренду.', 0],
      ['Иностранные площадки', 'СМИ и сайты вне юрисдикции РФ, которые игнорируют судебные решения. Убираем через инструменты Google.', 1],
      ['Копии чужого контента', 'Скопированные статьи, фото и видео. Удаляем по жалобе DMCA.', 2],
      ['Сохранённые копии', 'Кэш уже удалённых страниц и картинки в Google.', 4],
      ['Отзывы в Google Maps', 'Ложные и заказные отзывы о компании на картах.', 3],
      ['Личные данные', 'Адреса, телефоны и документы, которые попали в выдачу.', null],
    ],
    groundsTitle: 'Законные основания для деиндексации в Google',
    grounds: [
      ['Авторское право в цифровую эпоху', 'DMCA', 'Копии чужого контента в выдаче Google'],
      ['Честь, достоинство и деловая репутация', 'ст. 152 ГК РФ', 'Клевета и ложные факты'],
      ['Авторские права', 'ст. 1255 ГК РФ', 'Контент, нарушающий авторские права или товарный знак'],
      ['Частная жизнь и личная тайна', 'ст. 23 и 24 Конституции РФ', 'Личные фото, видео, переписка и данные'],
    ],
    proof: [1, 0, 2, 5, 8],
    processTitle: 'Как происходит удаление ссылки?',
    cases: [3, 1],
    faq: [
      ['От чего зависит цена удаления ссылки из Google?', 'От площадки, юрисдикции и правового основания: удалить материал с иностранного сайта сложнее, чем с российского. Точную цену назовём после бесплатного аудита.'],
      ['Можно ли удалить информацию из Гугла, если сайт за рубежом?', 'Да. Если сайт вне юрисдикции РФ и игнорирует решения суда, мы работаем через инструменты Google и правовые основания, которые он принимает.'],
      ['Что если ссылка снова появится в выдаче?', 'Исправим бесплатно. Гарантия на результат записана в договоре.'],
      ['Удаляется ли материал с самого сайта или только из выдачи?', 'Деиндексация убирает ссылку из поиска Google, сама страница может остаться доступной по прямой ссылке. Если нужно удалить материал с площадки, подойдёт услуга «Удаление информации с различных сайтов».'],
    ],
    offerLd: { '@type': 'Offer', priceSpecification: { '@type': 'PriceSpecification', minPrice: 150000, priceCurrency: 'RUB' }, description: 'Цена зависит от ссылки. Оплата после деиндексации.', availability: 'https://schema.org/InStock' },
    serviceType: 'Деиндексация ссылок в Google',
  },
  {
    key: 'sites', path: '/services/udalenie-informaczii-s-razlichnyh-sajtov/',
    name: 'Удаление информации с различных сайтов',
    title: 'Удаление информации с сайтов: услуги под ключ | Primerep',
    desc: 'Удаление негативной информации с сайтов, форумов, СМИ и соцсетей. Законные методы, конфиденциальность и гарантия результата. Опыт Primerep с 2019 года.',
    h1: ['Удаление информации', 'с&nbsp;различных сайтов'],
    lead: 'Удаляем статьи в&nbsp;СМИ, негативные отзывы, посты в&nbsp;соцсетях и&nbsp;компромат — для компании, бренда, персоны или медийной личности',
    price: 'от 100 000 ₽', priceUnit: 'за материал', priceNote: 'точную цену назовём после аудита',
    facts: [['от 100 000 ₽', 'за материал'], ['от 10 дней', 'срок удаления'], ['Без предоплаты', 'оплата по результату']],
    whenTitle: 'Когда нужно удалить информацию с сайта?',
    when: [
      ['Ваши права нарушены', 'Размещена негативная информация, угрожающая вашему личному или деловому авторитету.'],
      ['Старые данные больше не актуальны', 'В интернете остались забытые аккаунты, страницы или сайты, которыми вы не управляете, продолжают всплывать в выдаче.'],
      ['Нужно защитить бизнес и репутацию', 'Негативные ссылки подрывают доверие клиентов, отпугивают партнёров и снижают продажи.'],
    ],
    termsTitle: 'Цена удаления негатива и условия',
    offer: 'Удаляем нежелательную информацию с сайтов — из Википедии, СМИ, отзовиков и соцсетей, — чтобы защитить вашу репутацию и устранить негативное влияние на бизнес.',
    termRemoval: 'Удаление занимает от 10 дней.',
    canTitle: 'Откуда удаляем',
    can: [
      ['СМИ', 'Статьи и новости в российских и зарубежных изданиях. Удаляем без привлечения внимания.', 0],
      ['Компромат-сайты', 'Публикации на «сливных» и компроматных ресурсах, включая копии на десятках сайтов.', 2],
      ['Негативные отзывы', 'Ложные и заказные отзывы о компании на Otzovik, 2ГИС, Яндекс Картах и Google Maps.', 3],
      ['Социальные сети и Telegram', 'Instagram, YouTube, Facebook, TikTok, VK, Одноклассники, каналы и чаты.', null],
      ['Форумы и блоги', 'Обсуждения, посты и комментарии с вашими данными.', null],
      ['Дзен и медиаплатформы', 'Статьи на платформах с пользовательским контентом.', 5],
    ],
    groundsTitle: 'Законные основания для удаления',
    grounds: [
      ['Правила площадок', 'YouTube, Rutube, LiveJournal', 'Оскорбления, угрозы, нарушение правил сервиса'],
      ['Честь, достоинство и деловая репутация', 'ст. 152 ГК РФ', 'Клевета и ложные факты'],
      ['Авторские права', 'ст. 1255 ГК РФ', 'Контент, нарушающий авторские права или товарный знак'],
      ['Частная жизнь и личная тайна', 'ст. 23 и 24 Конституции РФ', 'Личные фото, видео, переписка и данные'],
    ],
    proof: [5, 6, 2, 7, 8, 9],
    processTitle: 'Как происходит удаление?',
    cases: [0, 2],
    faq: [
      ['С каких площадок вы удаляете информацию?', 'СМИ, компромат-сайты, отзовики, соцсети, Telegram, форумы и зарубежные сайты. Возможность удаления с конкретной площадки оценим на бесплатном аудите.'],
      ['Узнает ли автор публикации, что мы её удаляем?', 'Нет. Мы не связываемся с авторами контента, чтобы избежать новых конфликтов, и решаем вопрос с администрацией площадки и техподдержкой.'],
      ['Можно ли удалить информацию с сайта без суда?', 'Да, в большинстве случаев. Сначала добиваемся удаления через администрацию площадки, её правила и досудебное требование. Суд нужен, только если сайт отказывается, — тогда готовим документы с юристом.'],
      ['Можно ли удалить всю информацию о себе из интернета?', 'Удаление информации из интернета целиком возможно редко: часть сведений публикуется законно, например в реестрах и судебных базах. Но негатив, личные данные и недостоверные материалы удаляем с сайтов и из поиска. Что можно убрать в вашем случае, скажем на бесплатном аудите.'],
      ['Что если материал снова появится на сайте?', 'Исправим бесплатно: гарантия записана в договоре.'],
      ['Можно ли удалить статью, если суд уже вынес решение, а сайт его не исполняет?', 'Да. В таких случаях мы работаем через администрацию площадки, хостинг и поисковые системы, в том числе с сайтами вне юрисдикции РФ.'],
    ],
    offerLd: { '@type': 'Offer', priceSpecification: { '@type': 'PriceSpecification', minPrice: 100000, priceCurrency: 'RUB' }, description: 'За материал. Оплата после удаления.', availability: 'https://schema.org/InStock' },
    serviceType: 'Удаление информации с сайтов',
  },
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

// ————————————————————————————————— СТРАНИЦА УСЛУГИ —————————————————————————————————
function servicePage(s) {
  const related = (wp.related[s.key] || []).slice(0, 6);
  const crumbItems = [['Главная', '/'], ['Услуги', '/services/'], [s.name, s.path]];
  const terms = [
    ['Срок исполнения', `${s.termRemoval} Мы действуем оперативно, чтобы минимизировать любые риски, связанные с долгосрочным присутствием негативных материалов в поисковой выдаче.`],
    ['Гарантия на удаление', 'Мы даём гарантию на результат. Если удалённая ссылка снова появляется в выдаче, мы устраним её бесплатно, исправив ситуацию в кратчайшие сроки.'],
    ['Оплата по результату', 'Оплата производится только после полной деиндексации ссылки. Мы приступаем к работе без предоплаты, и вам не нужно платить до того момента, как результат будет достигнут.'],
    ['Прозрачность работы', 'Вы будете в курсе каждого этапа работы — от начала до успешного удаления ссылки. Мы предоставляем подробные отчёты и подтверждения по выполнению задачи.'],
  ];
  const pairs = [...s.faq, ...generalPairs.slice(1, 5)];
  const others = SERVICES.filter((o) => o.key !== s.key);
  const body = `
  <!-- Первый экран: голова справа, цена сразу -->
  <section class="hero room page-hero" data-room="page" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <h1 class="hero__title">${s.h1.map((x) => `<span>${x}</span>`).join(' ')}</h1>
      <p class="hero__lead">${s.lead}</p>
      <ul class="facts">
        ${s.facts.map(([b, t], i) => `<li><b${i === 0 ? ' class="num"' : ''}>${b}</b> ${t}</li>`).join('\n        ')}
      </ul>
      ${heroActions}
    </div>
  </section>

  <!-- Когда стоит обратиться -->
  <section class="paper sec">
    <div class="wrap">
      <h2 class="h2">${s.whenTitle}</h2>
      <ol class="when">
        ${s.when.map(([t, d], i) => `<li><span class="when__n num">0${i + 1}</span><h3 class="h3">${t}</h3><p>${d}</p></li>`).join('\n        ')}
      </ol>
      <div class="nudge">
        <p class="nudge__t">Узнайте точный ответ по&nbsp;вашей ситуации за&nbsp;15&nbsp;минут</p>
        <p>Проведём первичный аудит-консультацию бесплатно.</p>
        <a class="btn btn--ink" href="#contact" data-lead-open>Связаться с нами</a>
      </div>
    </div>
  </section>

  <!-- Стоимость и условия -->
  <section class="paper paper--deep sec" id="price">
    <div class="wrap price-grid">
      <div class="price-card">
        <p class="kicker">Стоимость</p>
        <p class="price-card__num num">${s.price}</p>
        <p class="price-card__unit">${s.priceUnit} · ${s.priceNote}</p>
        ${s.priceDepends ? `<p class="price-card__note">${s.priceDepends}</p>` : ''}
        <a class="btn btn--ink" href="#contact" data-lead-open>Оставить заявку</a>
      </div>
      <div>
        <h2 class="h2">${s.termsTitle}</h2>
        <p class="lede"><strong>Что мы предлагаем:</strong> ${s.offer}</p>
        <dl class="terms">
          ${terms.map(([t, d]) => `<div><dt><h3 class="h3">${t}</h3></dt><dd>${d}</dd></div>`).join('\n          ')}
        </dl>
      </div>
    </div>
  </section>

  <!-- Что можно удалить -->
  <section class="paper sec">
    <div class="wrap">
      <div class="split">
        <h2 class="h2">${s.canTitle}</h2>
        <p class="lede">Работаем со всеми типами материалов. Если не нашли свой случай — опишите его на бесплатном аудите.</p>
      </div>
      <ul class="can">
        ${s.can.map(([t, d, r], i) => {
          const post = r !== null && related[r];
          return `<li><span class="can__n">${ROMAN[i]}</span><div><h3 class="h3">${t}</h3><p>${d}</p>${post ? `<a class="can__read" href="${post.path}">${post.title}</a>` : ''}</div></li>`;
        }).join('\n        ')}
      </ul>
    </div>
  </section>

  <!-- Досье: основания и скриншоты -->
  <section class="dossier sec" id="example">
    <div class="wrap">
      ${exhibit(s.proof)}
      <div class="grounds grounds--wide">
        <h2 class="h3">${s.groundsTitle}</h2>
        ${grounds(s.grounds)}
      </div>
    </div>
    ${ZOOM}
  </section>

  <!-- Процесс -->
  <section class="paper sec">
    <div class="wrap">
      <h2 class="h2">${s.processTitle}</h2>
      ${STEPS}
    </div>
  </section>

  <!-- Кейсы -->
  <section class="paper paper--deep sec">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Кейсы</h2>
        <a class="textlink" href="/category/cases/">Все кейсы</a>
      </div>
      <ul class="cases">
        ${s.cases.map((i) => CASES[i]).join('\n        ')}
      </ul>
    </div>
  </section>

  ${REVIEWS}

  <!-- Вопросы -->
  <section class="paper sec" id="faq">
    <div class="wrap faq-wrap">
      <div class="faq-aside">
        <h2 class="h2 h2--quiet">Вопросы</h2>
        <p class="faq-aside__ask">Не нашли ответ — <a href="https://t.me/PrimeRepru" rel="noopener">спросите в&nbsp;Telegram</a></p>
      </div>
      <div class="faq">
        ${s.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n        ')}
        ${FAQ_GENERAL.slice(1, 5).join('\n        ')}
      </div>
    </div>
  </section>

  <!-- Полезные материалы: связь услуги с блогом -->
  <section class="paper paper--deep sec">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Полезные материалы</h2>
        <a class="textlink" href="/blog/">Все статьи блога</a>
      </div>
      <div class="post-grid">
        ${related.slice(0, 3).map((p) => postCard(p)).join('\n        ')}
      </div>
      <ul class="read-more">
        ${related.slice(3).map((p) => `<li><a href="${p.path}">${p.title}</a><span>${p.cat}</span></li>`).join('\n        ')}
      </ul>
    </div>
  </section>

  <!-- Другие услуги -->
  <section class="paper sec sec--tight">
    <div class="wrap">
      <h2 class="h2 h2--quiet">Другие услуги</h2>
      <ul class="svc-mini">
        ${others.map((o) => `<li><a href="${o.path}"><span class="svc-mini__name">${o.name}</span><span class="svc-mini__price num">${o.price}</span>${ARROW}</a></li>`).join('\n        ')}
      </ul>
    </div>
  </section>

  ${FINAL}`;

  const ld = [
    { '@context': 'https://schema.org', '@type': 'Service', name: s.name, serviceType: s.serviceType, provider: { '@id': 'https://primerep.ru/#organization' }, areaServed: 'RU', url: 'https://primerep.ru' + s.path, offers: s.offerLd },
    faqLd(pairs),
    crumbsLd(crumbItems),
  ];
  return page({ title: s.title, desc: s.desc, canonical: s.path, body, ld, stage: true, cls: 'page page--service' });
}

// ————————————————————————————————— РАЗДЕЛ «УСЛУГИ» —————————————————————————————————
function hubPage() {
  const crumbItems = [['Главная', '/'], ['Услуги', '/services/']];
  const extra = [
    ['Статьи в СМИ', 'Новости и публикации в российских и зарубежных изданиях', '/b2b/udalit-statyu-smi-kak-zashhitit-biznes-ot-ugroz/'],
    ['Компромат', 'Публикации на компромат-сайтах и их копии', '/udalenie-informacii/udalit-kompromat-zakonnye-resheniya-dlya-zashhity-reputaczii/'],
    ['Видео на YouTube', 'Ролики, каналы и комментарии', '/ploshhadki/udalit-video-youtube-bystroe-reshenie-vashej-problemy/'],
    ['Отзывы', 'Otzovik, 2ГИС, Яндекс Карты, Google Maps, отзывы о работодателе', '/otzyvy/udalit-otzyv-otzovik-zakonno-instrukcziya-dlya-biznesa/'],
    ['Фото и видео', 'Личные и интимные материалы, фото во ВКонтакте', '/foto-video/udalit-foto-vk-bystro-i-bez-sledov-poshagovaya-instrukcziya/'],
    ['Личные данные', 'Адреса, телефоны, документы, цифровой след', '/personalnye-dannye/udalit-vse-dannye-o-sebe-zakonnye-sposoby-i-instrukczii/'],
    ['Посты в Telegram', 'Публикации в каналах и чатах', '/ploshhadki/udalit-post-telegram-bystro-i-bezopasno-dlya-biznesa/'],
    ['Клевета', 'Ложные факты о человеке или компании', '/poiskovaya-vydacha/udalit-klevetu-iz-interneta-zakonnye-i-bystrye-sposoby/'],
  ];
  const bullets = {
    yandex: ['Деиндексация по вашему имени или названию компании', 'Право на забвение, Яндекс Картинки и Карты', 'Если ссылка вернётся — исправим бесплатно'],
    google: ['Деиндексация по правовым основаниям и DMCA', 'Иностранные площадки вне юрисдикции РФ', 'Google Картинки, кэш и отзывы в Google Maps'],
    sites: ['СМИ, компромат-сайты, отзовики, соцсети, форумы', 'Без привлечения внимания и обращения к автору', 'Если материал снова появится — исправим'],
  };
  const body = `
  <section class="hero room page-hero" data-room="page" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <h1 class="hero__title"><span>Услуги</span> <span>по&nbsp;удалению</span> <span>информации</span></h1>
      <p class="hero__lead">Удалить из интернета можно любой контент: отзывы, посты, статьи, фото или видео. Изъятие информации производится полностью законными и безопасными методами.</p>
      <ul class="facts">
        <li><b class="num">от 90 000 ₽</b> за ссылку из Яндекса</li>
        <li><b>100% оплата</b> только после успешного удаления</li>
        <li><b>NDA</b> с первого дня</li>
      </ul>
      ${heroActions}
    </div>
  </section>

  <!-- Услуги и цены -->
  <section class="paper sec" id="prices">
    <div class="wrap">
      <div class="split">
        <h2 class="h2">Услуги по удалению материалов и деиндексации</h2>
        <p class="lede">Цену и срок фиксируем в договоре. <strong>100% оплата только после успешного удаления.</strong></p>
      </div>
      <ol class="svc-cards">
        ${SERVICES.map((s, i) => `<li class="svc-card">
          <span class="svc-card__n">${ROMAN[i]}</span>
          <h3 class="svc-card__name"><a href="${s.path}">${s.name}</a></h3>
          <p class="svc-card__price"><span class="num">${s.price}</span><small>${s.priceUnit} · ${s.priceNote}</small></p>
          <ul>${bullets[s.key].map((b) => `<li>${b}</li>`).join('')}</ul>
          <span class="svc-card__go">Условия и цена ${ARROW}</span>
        </li>`).join('\n        ')}
      </ol>
    </div>
  </section>

  <!-- Сравнение -->
  <section class="paper paper--deep sec">
    <div class="wrap">
      <h2 class="h2">Сравнение услуг</h2>
      <div class="compare-wrap" tabindex="0" role="region" aria-label="Таблица сравнения услуг">
        <table class="compare">
          <thead><tr><th scope="col"><span class="sr-only">Параметр</span></th>${SERVICES.map((s) => `<th scope="col"><a href="${s.path}">${s.name}</a></th>`).join('')}</tr></thead>
          <tbody>
            <tr><th scope="row">Что удаляем</th><td>Ссылку из выдачи Яндекса</td><td>Ссылку из выдачи Google</td><td>Материал на самом сайте</td></tr>
            <tr><th scope="row">Цена</th><td><b class="num">90 000 ₽</b> за ссылку, от&nbsp;2 — скидка</td><td><b class="num">от 150 000 ₽</b>, зависит от ссылки</td><td><b class="num">от 100 000 ₽</b> за материал</td></tr>
            <tr><th scope="row">Срок</th><td>от 10 дней</td><td>от 10 дней</td><td>от 10 дней</td></tr>
            <tr><th scope="row">Оплата</th><td>после деиндексации</td><td>после деиндексации</td><td>после удаления</td></tr>
            <tr><th scope="row">Гарантия</th><td>в договоре</td><td>в договоре</td><td>в договоре</td></tr>
            <tr><th scope="row">Конфиденциальность</th><td>NDA с первого дня</td><td>NDA с первого дня</td><td>NDA, к автору не обращаемся</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- Что ещё удаляем -->
  <section class="paper sec">
    <div class="wrap">
      <div class="split">
        <h2 class="h2">Что ещё мы удаляем</h2>
        <p class="lede">Подробные инструкции — в блоге. Если не хотите разбираться сами, сделаем за вас.</p>
      </div>
      <ul class="topics">
        ${extra.map(([t, d, h]) => `<li><a href="${h}"><span class="topics__t">${t}</span><span class="topics__d">${d}</span>${ARROW}</a></li>`).join('\n        ')}
      </ul>
    </div>
  </section>

  <!-- Как работаем -->
  <section class="paper paper--deep sec">
    <div class="wrap">
      <h2 class="h2">Как мы работаем</h2>
      ${STEPS}
    </div>
  </section>

  <!-- Почему оплата после результата -->
  <section class="dossier sec">
    <div class="wrap">
      <h2 class="h2">Почему оплата после результата</h2>
      <ol class="vows">
        <li><span class="vows__k">Договор</span><p>Обговариваем все условия и фиксируем их в договоре, сохраняя конфиденциальность предмета сделки.</p></li>
        <li><span class="vows__k">NDA</span><p>Заключаем договор о неразглашении. Информация о вас используется только ограниченным кругом сотрудников, непосредственно работающих над вашим делом.</p></li>
        <li><span class="vows__k">Оплата по факту</span><p>Приступаем к работе без предоплаты. Оплачиваете услуги по согласованной ранее стоимости — после результата.</p></li>
      </ol>
    </div>
  </section>

  <!-- Кейсы -->
  <section class="paper sec">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Кейсы</h2>
        <a class="textlink" href="/category/cases/">Все кейсы</a>
      </div>
      <ul class="cases">
        ${CASES.slice(0, 3).join('\n        ')}
      </ul>
    </div>
  </section>

  <!-- Вопросы -->
  <section class="paper paper--deep sec" id="faq">
    <div class="wrap faq-wrap">
      <div class="faq-aside">
        <h2 class="h2 h2--quiet">Вопросы</h2>
        <p class="faq-aside__ask">Не нашли ответ — <a href="https://t.me/PrimeRepru" rel="noopener">спросите в&nbsp;Telegram</a></p>
      </div>
      <div class="faq">
        ${FAQ_GENERAL.map((d) => d.replace('<a href="#example">Основания и примеры</a> — выше на странице.', 'Основания и примеры — <a href="/services/udalenie-ssylki-iz-yandeks-vydachi/#example">на странице услуги</a>.')).join('\n        ')}
      </div>
    </div>
  </section>

  ${FINAL}`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Услуги по удалению информации', url: 'https://primerep.ru/services/',
      mainEntity: { '@type': 'ItemList', itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Service', name: s.name, url: 'https://primerep.ru' + s.path, provider: { '@id': 'https://primerep.ru/#organization' }, offers: s.offerLd } })) } },
    faqLd(generalPairs),
    crumbsLd(crumbItems),
  ];
  return page({ title: 'Удаление информации: услуги от агентства Primerep', desc: 'Удалить из интернета можно любой контент: отзывы, посты, статьи, фото или видео. Изъятие информации производится полностью законными и безопасными методами.', canonical: '/services/', body, ld, stage: true, cls: 'page page--hub' });
}

// ————————————————————————————————— БЛОГ —————————————————————————————————
function blogPage() {
  const crumbItems = [['Главная', '/'], ['Блог', '/blog/']];
  const posts = wp.latest;
  const cats = [...wp.cats].sort((a, b) => b.count - a.count);
  const pages = Math.ceil(wp.total / 10);
  const body = `
  <section class="hero room page-hero page-hero--short" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <div class="blog-head">
        <div>
          <h1 class="hero__title"><span>Блог</span> <span>об&nbsp;удалении</span> <span>информации</span></h1>
          <p class="hero__lead">Инструкции и разборы: как законно убрать статьи, отзывы, фото и личные данные из интернета и поиска.</p>
        </div>
        <form class="blog-search" action="/" method="get" role="search">
          <label class="sr-only" for="blog-q">Поиск по блогу</label>
          <input id="blog-q" type="search" name="s" placeholder="Поиск по ${wp.total} статьям" autocomplete="off">
          <button type="submit" aria-label="Найти"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg></button>
        </form>
      </div>
      <nav class="chips" aria-label="Рубрики блога">
        <a class="chip chip--on" href="/blog/" aria-current="page">Все <span>${wp.total}</span></a>
        ${cats.map((c) => `<a class="chip" href="${c.path}">${c.name} <span>${c.count}</span></a>`).join('\n        ')}
      </nav>
    </div>
  </section>

  <section class="paper sec sec--blog">
    <div class="wrap">
      <h2 class="sr-only">Свежие статьи</h2>
      ${postCard(posts[0], { big: true, lazy: false })}
      <div class="post-grid">
        ${posts.slice(1, 6).map((p) => postCard(p)).join('\n        ')}
        <aside class="post-cta">
          <p class="kicker">Не хотите разбираться сами?</p>
          <p class="post-cta__t">Удалим за вас: бесплатный аудит за&nbsp;15&nbsp;минут</p>
          <p>Пришлите ссылки: проверим, что удаляется законно, назовём срок и стоимость. Оплата после результата.</p>
          <a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
        </aside>
        ${posts.slice(6, 12).map((p) => postCard(p)).join('\n        ')}
      </div>
      <nav class="pager" aria-label="Страницы блога">
        <span class="pager__cur" aria-current="page">1</span>
        <a href="/blog/page/2/">2</a>
        <a href="/blog/page/3/">3</a>
        <span class="pager__gap">…</span>
        <a href="/blog/page/${pages}/">${pages}</a>
        <a class="pager__next" href="/blog/page/2/">Дальше ${ARROW}</a>
      </nav>
    </div>
  </section>

  <section class="paper paper--deep sec sec--tight">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Услуги</h2>
        <a class="textlink" href="/services/">Все услуги и цены</a>
      </div>
      <ul class="svc-mini">
        ${SERVICES.map((o) => `<li><a href="${o.path}"><span class="svc-mini__name">${o.name}</span><span class="svc-mini__price num">${o.price}</span>${ARROW}</a></li>`).join('\n        ')}
      </ul>
    </div>
  </section>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Blog', name: 'Блог об удалении информации', url: 'https://primerep.ru/blog/', publisher: { '@id': 'https://primerep.ru/#organization' },
      blogPost: posts.slice(0, 10).map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: 'https://primerep.ru' + p.path, datePublished: p.date })) },
    crumbsLd(crumbItems),
  ];
  return page({ title: 'Блог об удалении информации от агентства Primerep', desc: 'Полезная информация об удалении контента из сети интернет, а также других всевозможных источников информации. Самая актуальная информация по теме в нашем блоге!', canonical: '/blog/', body, ld, cls: 'page page--blog' });
}

// ————————————————————————————————— СТАТЬЯ —————————————————————————————————
function articlePage() {
  const a = wp.article;
  const catPath = (wp.cats.find((c) => c.name === a.cat) || {}).path || '/blog/';
  const crumbItems = [['Главная', '/'], ['Блог', '/blog/'], [a.cat, catPath], [a.title, a.path]];
  // оглавление и якоря по H2
  let n = 0;
  const toc = [];
  let content = cleanWp(a.content).replace(/<h2>(.*?)<\/h2>/g, (_, t) => {
    const id = 'r' + (++n);
    toc.push([id, t]);
    return `<h2 id="${id}">${t}</h2>`;
  });
  // картинки статьи — из локальной копии WordPress (ссылки оставляем относительными)
  content = content.replace(/(src|srcset)="([^"]*)"/g, (_, attr, v) => `${attr}="${v.replace(/(^|,\s*)\/wp-content/g, `$1${WP}/wp-content`)}"`);
  content = content.replace(/<table>/g, '<div class="table-wrap" tabindex="0" role="region" aria-label="Таблица"><table>').replace(/<\/table>/g, '</table></div>');
  // карточка услуги — после третьего раздела, по смыслу статьи (Яндекс и Google)
  const svcBox = `<aside class="inline-svc" aria-label="Услуга по теме статьи">
        <p class="kicker">Сделаем за вас</p>
        <p class="inline-svc__t">Удалим ссылку из выдачи без риска для репутации</p>
        <ul>
          <li><a href="${SERVICES[0].path}">${SERVICES[0].name}</a><span class="num">${SERVICES[0].price}</span></li>
          <li><a href="${SERVICES[1].path}">${SERVICES[1].name}</a><span class="num">${SERVICES[1].price}</span></li>
        </ul>
        <p class="inline-svc__note">Без предоплаты: платите после деиндексации. Гарантия в договоре.</p>
      </aside>`;
  let h2seen = 0;
  content = content.replace(/<h2 id=/g, (m) => (++h2seen === 4 ? svcBox + '\n' + m : m));
  const related = [...(wp.related.yandex || []), ...(wp.related.google || [])].filter((p) => p.path !== a.path).slice(0, 3);
  const body = `
  <div class="read-progress" aria-hidden="true"><i data-read-progress></i></div>
  <section class="hero room page-hero page-hero--short page-hero--article" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <a class="chip chip--on" href="${catPath}">${a.cat}</a>
      <h1 class="article-title">${a.title}</h1>
      <p class="article-meta">
        <span>${a.author}</span>
        <time datetime="${a.date}">${ruDate(a.date)}</time>
        <span>${minutes(a.minutes)}</span>
      </p>
    </div>
  </section>

  <section class="paper article-sec">
    <div class="wrap">
      ${a.thumb ? `<figure class="article-cover"><img src="${WP}${a.thumb}" alt="${esc(a.title)}" width="1456" height="816"></figure>` : ''}
      <div class="article-grid">
        <aside class="toc" aria-label="Содержание">
          <p class="toc__h">Содержание</p>
          <ol>
            ${toc.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('\n            ')}
          </ol>
          <a class="toc__svc" href="${SERVICES[0].path}">
            <span class="kicker">Услуга</span>
            <span class="toc__svc-name">${SERVICES[0].name}</span>
            <span class="num">${SERVICES[0].price}</span>
          </a>
        </aside>
        <article class="prose">
          ${content}
          <footer class="article-foot">
            <p>Автор: <b>${a.author}</b> · обновлено <time datetime="${a.modified}">${ruDate(a.modified)}</time></p>
            <div class="share">
              <span>Поделиться:</span>
              <a href="https://t.me/share/url?url=https://primerep.ru${a.path}" rel="noopener">Telegram</a>
              <a href="https://vk.com/share.php?url=https://primerep.ru${a.path}" rel="noopener">ВКонтакте</a>
            </div>
          </footer>
        </article>
      </div>
    </div>
  </section>

  <!-- CTA в конце статьи (выводит шаблон, а не каждая статья) -->
  <section class="room sec sec--cta-band">
    <div class="wrap">
      <div class="cta-band">
        <div>
          <h2 class="h2">Нужно убрать страницу из выдачи?</h2>
          <p class="lede">Пришлите ссылку, и за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Оплата только после результата.</p>
        </div>
        <div class="cta-band__btns">
          <a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
          <a class="btn btn--line" href="https://t.me/PrimeRepru" rel="noopener">Написать в Telegram</a>
        </div>
      </div>
    </div>
  </section>

  <section class="paper paper--deep sec">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Читайте также</h2>
        <a class="textlink" href="/blog/">Все статьи</a>
      </div>
      <div class="post-grid">
        ${related.map((p) => postCard(p)).join('\n        ')}
      </div>
    </div>
  </section>`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, datePublished: a.date, dateModified: a.modified, author: { '@type': 'Person', name: a.author }, publisher: { '@id': 'https://primerep.ru/#organization' }, mainEntityOfPage: 'https://primerep.ru' + a.path, image: a.thumb ? 'https://primerep.ru' + a.thumb : undefined },
    crumbsLd(crumbItems),
  ];
  return page({ title: `${a.title} — Primerep`, desc: a.excerpt, canonical: a.path, body, ld, cls: 'page page--article' });
}

// ————————————————————————————————— ОСТАЛЬНЫЕ ШАБЛОНЫ —————————————————————————————————
const wp2 = JSON.parse(fs.readFileSync(path.join(here, '_data/wp2.json'), 'utf8'));
const CASE_SUMMARY = Object.fromEntries(CASES.map((li) => [
  li.match(/href="([^"]+)"/)[1],
  { was: strip(li.match(/<span class="cases__was">([\s\S]*?)<\/span>/)[1]), now: strip(li.match(/<span class="cases__now">([\s\S]*?)<\/span>/)[1]) },
]));
const CASE_SERVICE = { '/cases/udalenie_statei_zarubezhniy_sait/': 1 }; // остальные кейсы — про удаление с сайтов
const cleanWp = (html) => html
  // мусор из старых статей: блок «Ключевые слова по теме» и картинки со ссылкой на страницу вложения вместо файла
  .replace(/<h3[^>]*>\s*Ключевые слова по теме\s*<\/h3>\s*<p[^>]*>[\s\S]*?<\/p>/g, '')
  .replace(/<img(?![^>]*\bsrc="[^"]*\.(?:jpe?g|png|webp|gif|avif|svg)(?:\?[^"]*)?")[^>]*>/gi, '')
  .replace(/ class="[^"]*eplus[^"]*"/g, '')
  .replace(/<div style="height:[^"]*"[^>]*><\/div>/g, '')
  .replace(/<\/ul>\s*<ul[^>]*>/g, '')            // соседние списки из одного пункта — в один список
  .replace(/<p>\s*<\/p>/g, '')
  .replace(/<h2>\s*<strong>([\s\S]*?)<\/strong>\s*<\/h2>/g, '<h2>$1</h2>')
  .replace(/http:\/\/localhost:8080/g, '')
  // картинки — из локальной копии WordPress (в теме останутся относительными)
  .replace(/(src|srcset)="([^"]*)"/g, (_, attr, v) => `${attr}="${v.replace(/(^|,\s*)\/wp-content/g, `$1${WP}/wp-content`)}"`);
const svcStrip = (idx) => `<ul class="svc-mini">
        ${idx.map((i) => SERVICES[i]).map((o) => `<li><a href="${o.path}"><span class="svc-mini__name">${o.name}</span><span class="svc-mini__price num">${o.price}</span>${ARROW}</a></li>`).join('\n        ')}
      </ul>`;
const searchForm = (value = '') => `<form class="blog-search" action="/" method="get" role="search">
          <label class="sr-only" for="q-${value ? 'r' : 'b'}">Поиск по блогу</label>
          <input id="q-${value ? 'r' : 'b'}" type="search" name="s" value="${esc(value)}" placeholder="Поиск по ${wp.total} статьям" autocomplete="off">
          <button type="submit" aria-label="Найти"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg></button>
        </form>`;
const ctaBand = (title, text) => `<section class="room sec sec--cta-band">
    <div class="wrap">
      <div class="cta-band">
        <div>
          <h2 class="h2">${title}</h2>
          <p class="lede">${text}</p>
        </div>
        <div class="cta-band__btns">
          <a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
          <a class="btn btn--line" href="https://t.me/PrimeRepru" rel="noopener">Написать в Telegram</a>
        </div>
      </div>
    </div>
  </section>`;

// ——— Рубрика блога (тот же шаблон — для меток) ———
function categoryPage() {
  const c = wp2.category;
  const crumbItems = [['Главная', '/'], ['Блог', '/blog/'], [c.name, c.path]];
  const cats = [...wp.cats].sort((a, b) => b.count - a.count);
  const toServices = c.slug === 'poiskovaya-vydacha' ? [0, 1] : [2];
  const body = `
  <section class="hero room page-hero page-hero--short" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <div class="blog-head">
        <div>
          <h1 class="hero__title"><span>${c.name}</span></h1>
          <p class="hero__lead">${strip(c.desc)}</p>
          <p class="hero__count"><span class="num">${c.count}</span> ${plural(c.count, 'статья', 'статьи', 'статей')} в рубрике</p>
        </div>
        ${searchForm()}
      </div>
      <nav class="chips" aria-label="Рубрики блога">
        <a class="chip" href="/blog/">Все <span>${wp.total}</span></a>
        ${cats.map((x) => (x.slug === c.slug ? `<a class="chip chip--on" href="${x.path}" aria-current="page">${x.name} <span>${x.count}</span></a>` : `<a class="chip" href="${x.path}">${x.name} <span>${x.count}</span></a>`)).join('\n        ')}
      </nav>
    </div>
  </section>

  <section class="paper sec sec--blog">
    <div class="wrap">
      <h2 class="sr-only">Статьи рубрики</h2>
      <div class="post-grid">
        ${c.posts.slice(0, 5).map((p) => postCard(p)).join('\n        ')}
        <aside class="post-cta">
          <p class="kicker">Сделаем за вас</p>
          <p class="post-cta__t">Удалим ссылку из выдачи без риска</p>
          <p>Яндекс — 90 000 ₽ за ссылку, Google — от 150 000 ₽. Оплата после деиндексации, гарантия в договоре.</p>
          <a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
        </aside>
        ${c.posts.slice(5).map((p) => postCard(p)).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="paper paper--deep sec sec--tight">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Услуги по теме</h2>
        <a class="textlink" href="/services/">Все услуги и цены</a>
      </div>
      ${svcStrip(toServices)}
    </div>
  </section>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, url: 'https://primerep.ru' + c.path, description: strip(c.desc) }, crumbsLd(crumbItems)];
  return page({ title: `${c.name} — блог Primerep`, desc: strip(c.desc), canonical: c.path, body, ld, cls: 'page page--blog' });
}

// ——— Кейсы: список ———
function casesPage() {
  const k = wp2.cases;
  const crumbItems = [['Главная', '/'], ['Кейсы', k.path]];
  const body = `
  <section class="hero room page-hero page-hero--short" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <h1 class="hero__title"><span>Кейсы</span></h1>
      <p class="hero__lead">${strip(k.desc)}</p>
      <ul class="facts">
        <li><b class="num">1350</b> клиентов за последние 5 лет</li>
        <li><b class="num">85%</b> задач решаем без суда</li>
        <li><b>NDA</b> имена и площадки скрыты</li>
      </ul>
    </div>
  </section>

  <section class="paper sec">
    <div class="wrap">
      <h2 class="sr-only">Все кейсы</h2>
      <ol class="case-rows">
        ${k.posts.map((p, i) => {
          const sum = CASE_SUMMARY[p.path] || { was: p.excerpt, now: '' };
          return `<li class="case-row">
          <a href="${p.path}">
            <span class="case-row__img">${p.thumb ? `<img src="${WP}${p.thumb}" alt="" width="1024" height="585" loading="lazy">` : ''}</span>
            <span class="case-row__body">
              <span class="case-row__n">Кейс ${ROMAN[i]}</span>
              <span class="case-row__t">${p.title}</span>
              <span class="case-row__was"><b>Ситуация</b>${sum.was}</span>
              ${sum.now ? `<span class="case-row__now"><b>Результат</b>${sum.now}</span>` : ''}
              <span class="cases__go">Читать кейс</span>
            </span>
          </a>
        </li>`;
        }).join('\n        ')}
      </ol>
    </div>
  </section>

  ${REVIEWS}

  ${ctaBand('Похожая ситуация?', 'Опишите её, и за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Оплата только после результата.')}`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Кейсы', url: 'https://primerep.ru' + k.path }, crumbsLd(crumbItems)];
  return page({ title: 'Кейсы — Primerep', desc: strip(k.desc), canonical: k.path, body, ld, cls: 'page page--cases' });
}

// ——— Кейс ———
function casePage() {
  const c = wp2.case;
  const crumbItems = [['Главная', '/'], ['Кейсы', wp2.cases.path], [c.title, c.path]];
  const sum = CASE_SUMMARY[c.path];
  const svc = SERVICES[CASE_SERVICE[c.path] ?? 2];
  let content = cleanWp(c.content)
    .replace(/<p><strong>Результат:<\/strong>\s*([\s\S]*?)<\/p>/, '<div class="result-callout"><p class="kicker">Результат</p><p>$1</p></div>')
    .replace(/<p><strong><a href="[^"]*"[^>]*>Свяжитесь с нами\s*<\/a>([\s\S]*?)<\/strong><\/p>/, '');
  const others = wp2.cases.posts.filter((p) => p.path !== c.path).slice(0, 3);
  const body = `
  <div class="read-progress" aria-hidden="true"><i data-read-progress></i></div>
  <section class="hero room page-hero page-hero--short page-hero--article" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <a class="chip chip--on" href="${wp2.cases.path}">Кейс</a>
      <h1 class="article-title">${c.title}</h1>
      <p class="article-meta"><span>Primerep</span><time datetime="${c.date}">${ruDate(c.date)}</time><span>Имена и площадки скрыты по NDA</span></p>
    </div>
  </section>

  <section class="paper article-sec">
    <div class="wrap">
      ${sum ? `<div class="case-sum">
        <div class="case-sum__was"><p class="kicker">Ситуация</p><p>${sum.was}</p></div>
        <div class="case-sum__now"><p class="kicker">Результат</p><p>${sum.now}</p></div>
        <a class="case-sum__svc" href="${svc.path}"><span class="kicker">Услуга</span><span>${svc.name}</span><span class="num">${svc.price}</span></a>
      </div>` : ''}
      <div class="article-grid article-grid--solo">
        <div></div>
        <article class="prose">
          ${content}
        </article>
      </div>
    </div>
  </section>

  ${ctaBand('Похожая ситуация?', 'Опишите её, и за 15 минут скажем, что удаляется законно, за какой срок и сколько это стоит. Оплата только после результата.')}

  <section class="paper paper--deep sec">
    <div class="wrap">
      <div class="split split--quiet">
        <h2 class="h2 h2--quiet">Другие кейсы</h2>
        <a class="textlink" href="${wp2.cases.path}">Все кейсы</a>
      </div>
      <ul class="cases">
        ${others.map((p) => CASES.find((li) => li.includes(`href="${p.path}"`))).filter(Boolean).join('\n        ')}
      </ul>
    </div>
  </section>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: c.title, datePublished: c.date, dateModified: c.modified, author: { '@id': 'https://primerep.ru/#organization' }, publisher: { '@id': 'https://primerep.ru/#organization' } }, crumbsLd(crumbItems)];
  return page({ title: `${c.title} — кейс Primerep`, desc: sum ? sum.was + ' ' + sum.now : c.excerpt, canonical: c.path, body, ld, cls: 'page page--article page--case' });
}

// ——— Результаты поиска ———
function searchPage() {
  const s = wp2.search;
  const words = s.query.split(/\s+/).map((w) => w.slice(0, Math.max(4, w.length - 2))); // корни слов для подсветки
  const mark = (t) => words.reduce((acc, w) => acc.replace(new RegExp(`(${w}[а-яё]*)`, 'gi'), '<mark class="q">$1</mark>'), esc(t));
  const pages = Math.ceil(s.found / 8);
  const body = `
  <section class="hero room page-hero page-hero--short" id="top">
    <div class="wrap hero__inner">
      ${crumbs([['Главная', '/'], ['Поиск', '/?s=']])}
      <div class="blog-head">
        <div>
          <h1 class="hero__title"><span>Поиск:</span> <span>«${esc(s.query)}»</span></h1>
          <p class="hero__count">${plural(s.found, 'Найден', 'Найдено', 'Найдено')} <span class="num">${s.found}</span> ${plural(s.found, 'материал', 'материала', 'материалов')}</p>
        </div>
        ${searchForm(s.query)}
      </div>
    </div>
  </section>

  <section class="paper sec sec--blog">
    <div class="wrap results-wrap">
      <ol class="results">
        ${s.posts.map((p) => `<li>
          <a href="${p.path}">
            <span class="post-card__meta"><span class="chip">${p.cat}</span><time datetime="${p.date}">${ruDate(p.date)}</time><span>${minutes(p.minutes)}</span></span>
            <span class="results__t">${mark(p.title)}</span>
            <span class="results__x">${mark(p.excerpt)}</span>
          </a>
        </li>`).join('\n        ')}
      </ol>
      <aside class="results-side">
        <div class="post-cta">
          <p class="kicker">Не нашли ответ?</p>
          <p class="post-cta__t">Спросите специалиста</p>
          <p>Ответим в Telegram в течение 5 минут или разберём ситуацию на бесплатном аудите.</p>
          <a class="btn btn--solid" href="#contact" data-lead-open>Оставить заявку</a>
        </div>
        <p class="results-side__h">Частые темы</p>
        <div class="tags">${wp2.tags.map((t) => `<a class="chip" href="${t.path}">${t.name}</a>`).join('')}</div>
      </aside>
      <nav class="pager" aria-label="Страницы результатов">
        <span class="pager__cur" aria-current="page">1</span>
        <a href="/page/2/?s=${encodeURIComponent(s.query)}">2</a>
        <a href="/page/3/?s=${encodeURIComponent(s.query)}">3</a>
        <span class="pager__gap">…</span>
        <a href="/page/${pages}/?s=${encodeURIComponent(s.query)}">${pages}</a>
        <a class="pager__next" href="/page/2/?s=${encodeURIComponent(s.query)}">Дальше ${ARROW}</a>
      </nav>
    </div>
  </section>`;
  return page({ title: `Результаты поиска «${s.query}» — Primerep`, desc: `Статьи блога Primerep по запросу «${s.query}».`, canonical: '/?s=', body, cls: 'page page--search' })
    .replace('<meta name="description"', '<meta name="robots" content="noindex, follow">\n<meta name="description"');
}

// ——— 404 ———
function notFoundPage() {
  const body = `
  <section class="hero room page-hero page-404" data-room="page" id="top">
    <div class="wrap hero__inner">
      <p class="e404" aria-hidden="true">404</p>
      <h1 class="hero__title"><span>Страница</span> <span>не&nbsp;найдена</span></h1>
      <p class="hero__lead">Похоже, этой страницы больше нет. Иногда исчезновение — хорошая новость, но эту страницу удалили не&nbsp;мы.</p>
      ${searchForm()}
      <div class="actions">
        <a class="btn btn--solid" href="/">На главную</a>
        <a class="btn btn--line" href="/services/">Услуги и цены</a>
        <a class="btn btn--line" href="/blog/">Блог</a>
      </div>
      <nav class="chips" aria-label="Частые темы">
        ${wp2.tags.slice(0, 8).map((t) => `<a class="chip" href="${t.path}">${t.name}</a>`).join('\n        ')}
      </nav>
    </div>
  </section>`;
  return page({ title: 'Страница не найдена — Primerep', desc: 'Страница не найдена.', canonical: '/404/', body, stage: true, cls: 'page page--404' })
    .replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"');
}

// ——— Текстовая страница (политика, соглашение) ———
function textPage(key) {
  const p = wp2.pages[key];
  const crumbItems = [['Главная', '/'], [p.title, p.path]];
  const toc = [];
  let content = cleanWp(p.content)
    .replace(/<strong>\s*(\d+)\.\s+([^<]+?)\s*<\/strong>(\s*<br\s*\/?>)*/g, (_, n, t) => { toc.push([`s${n}`, `${n}. ${t}`]); return `</p><h2 id="s${n}">${n}. ${t}</h2><p>`; })
    .replace(/(<br\s*\/?>\s*){1,2}/g, '</p><p>')
    .replace(/<strong>\s*\/?\s*<\/strong>/g, '')
    .replace(/<p>\s*<\/p>/g, '')
    .replace(/(^|[\s>«(])\/(agreement|politics)\//g, '$1https://primerep.ru/$2/');
  content = content.replace(/<strong>\s*<\/strong>/g, '');
  const body = `
  <section class="hero room page-hero page-hero--short" id="top">
    <div class="wrap hero__inner">
      ${crumbs(crumbItems)}
      <h1 class="article-title">${p.title}</h1>
      <p class="article-meta"><span>Primerep</span><span>Редакция от <time datetime="${p.modified}">${ruDate(p.modified)}</time></span></p>
    </div>
  </section>

  <section class="paper article-sec">
    <div class="wrap">
      <div class="article-grid">
        <aside class="toc toc--plain" aria-label="Разделы">
          ${toc.length ? `<p class="toc__h">Разделы</p>
          <ol>
            ${toc.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('\n            ')}
          </ol>` : ''}
        </aside>
        <article class="prose prose--legal">
          ${content}
        </article>
      </div>
    </div>
  </section>`;
  return page({ title: `${p.title} — Primerep`, desc: p.title + ' сайта primerep.ru.', canonical: p.path, body, cls: 'page page--text' });
}

write('services/index.html', hubPage());
for (const s of SERVICES) write(`services/${s.key}/index.html`, servicePage(s));
write('blog/index.html', blogPage());
write('blog/article/index.html', articlePage());
write('blog/category/index.html', categoryPage());
write('cases/index.html', casesPage());
write('cases/case/index.html', casePage());
write('search/index.html', searchPage());
write('404/index.html', notFoundPage());
write('pages/politics/index.html', textPage('politics'));
write('pages/agreement/index.html', textPage('agreement'));
